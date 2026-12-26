/* Elsewhere — Casefiles v3. Short coherent thrillers, real consequences, and earned endings. */
(()=>{"use strict";
const L=(zh,en)=>[zh,en];
const CASES=window.ELSEWHERE_CASEFILES||{};
const META=[
 {id:"amalfi",name:L("继承阿马尔菲海岸的豪宅","An Amalfi Villa Is Yours"),place:L("意大利 · 阿马尔菲","ITALY · AMALFI"),tag:L("奢华 · 反转","LUXURY · REVERSAL"),color:"#cf7c51"},
 {id:"paris",name:L("巴黎：邂逅全新恋情","A New Love Story in Paris"),place:L("法国 · 巴黎","FRANCE · PARIS"),tag:L("浪漫 · 新邂逅","ROMANCE · NEW LOVE"),color:"#be7591"},
 {id:"tokyo",name:L("今晚，夺回你的巨星人生","Take Back Your Superstar Life"),place:L("日本 · 东京","JAPAN · TOKYO"),tag:L("巨星 · 逆袭","STARDOM · COMEBACK"),color:"#8e70c8"},
 {id:"moon",name:L("我在月球开五星级酒店","I Own a Five-Star Hotel on the Moon"),place:L("月球 · 地球观景酒店","THE MOON · EARTH-VIEW HOTEL"),tag:L("宇宙 · 离谱奢华","COSMIC · ABSURD LUXURY"),color:"#7b79c8"},
 {id:"monday",name:L("我买下了全城的星期一","I Bought the City's Monday"),place:L("童话城 · 魔法星期一","FAIRYTALE CITY · MAGIC MONDAY"),tag:L("荒诞 · 魔法喜剧","SURREAL · MAGIC COMEDY"),color:"#c779a0"},
 {id:"iceland",name:L("极光之夜，收到失踪者的求救","An SOS Beneath the Aurora"),place:L("冰岛 · 极光之夜","ICELAND · NORTHERN LIGHTS"),tag:L("极光 · 惊险","AURORA · THRILLER"),color:"#568f99"},
 {id:"maldives",name:L("一觉醒来，继承私人海岛","You Wake Up Owning an Island"),place:L("马尔代夫 · 私人海岛","MALDIVES · PRIVATE ISLAND"),tag:L("海岛 · 反击","PARADISE · COMEBACK"),color:"#4c9e9b"},
 {id:"swiss",name:L("雪山豪华列车的秘密拍卖","A Secret Auction on the Alpine Express"),place:L("瑞士 · 阿尔卑斯山","SWITZERLAND · THE ALPS"),tag:L("豪华列车 · 悬疑","LUXURY TRAIN · MYSTERY"),color:"#7495c0"}
];
const NEW_TITLES={
 amalfi:{name:L("继承阿马尔菲海岸的豪宅","An Amalfi Villa Is Yours"),tag:L("豪宅 · 自由","LUXURY · FREEDOM")},
 paris:{name:L("巴黎：邂逅全新恋情","A New Love Story in Paris"),tag:L("浪漫 · 新邂逅","ROMANCE · NEW LOVE")},
 tokyo:{name:L("今夜我是东京超级巨星","Tonight, I'm Tokyo's Superstar"),tag:L("巨星 · 逆袭","STARDOM · COMEBACK")},
 iceland:{name:L("极光下的温柔奇迹","A Night of Aurora and Wonder"),tag:L("治愈 · 心动","WONDER · ROMANCE")},
 maldives:{name:L("继承一座会航行的私人海岛","My Floating Private Island"),tag:L("奢华 · 离谱","LUXURY · WILD")},
 swiss:{name:L("雪山列车：离谱奢华的一夜","The Wild Luxury Alpine Express"),tag:L("荒诞 · 奇遇","SPECTACLE · ADVENTURE")}
};
for(const meta of META)Object.assign(meta,NEW_TITLES[meta.id]||{});
// The VIP lobby shows only lives rebuilt as played stories and SHIPped (PA 12-23, jxianhua 22:4x PST). A life leaves this list
// hidden, not deleted (its files and the free version stay as they are); add its id here when its rebuild ships.
const SHOWN=["moon","tokyo","amalfi","maldives","paris"];
for(let i=META.length-1;i>=0;i--)if(!SHOWN.includes(META[i].id))META.splice(i,1);
// Lives rebuilt as played stories lead the list and sell their own story on the card.
const lifeCard=id=>window.ELSEWHERE_LIVES?.[id]?.card||null;
const cardOrder=()=>META.filter(m=>lifeCard(m.id)).concat(META.filter(m=>!lifeCard(m.id)));
for(const meta of META)if(!CASES[meta.id])throw Error("Missing Elsewhere casefile: "+meta.id);
const Q={
 hero:L("换一段人生，亲手改写结局。","A new life. A story only you can change."),
 intro:L("先过上梦寐以求的生活，再揭开一个不得不面对的秘密。你做的决定会留下真实后果。","Wake up in a life you once dreamed of. Uncover its secret—and live with the consequences."),
 random:L("随机开启一段人生","Surprise me"),menu:L("菜单","Menu"),ruleToast:L("得分最高的一项决定结局","Top stat = ending"),checkin:L("入住月球酒店","Check in to the Moon"),explore:L("选择人生","Choose your life"),
 tiny:L("六段冒险 · 每局五幕 · 结局由你争取","6 ADVENTURES · 5 MOMENTS EACH · EARN YOUR ENDING"),
 gallery:L("结局收藏","Endings discovered"),saved:L("已解锁","discovered"),none:L("你的第一段故事，还没有开始。","Your first case is waiting."),
 home:L("其他人生","All lives"),choice:L("你准备怎么做？","WHAT WILL YOU DO?"),
 proof:L("证据","Evidence"),allies:L("支援","Allies"),leverage:L("筹码","Leverage"),
 stake:L("本次目标","YOUR MISSION"),next:L("继续调查","Continue"),endingNext:L("看看你的结局","Reveal the outcome"),
 reveal:L("揭开真相","Reveal the truth"),sealed:L("刚找到的线索，将在下一刻改写整件事。","What you've found is about to change everything."),
 twist:L("关键反转","THE REVEAL"),result:L("你的行动带来的后果","WHAT YOUR ACTION CHANGED"),
 prior:L("上一幕，你成功做到","LAST TIME YOU"),secret:L("隐藏证据已收集","Hidden evidence secured"),
 findSecret:L("发现一份隐藏证据","Find hidden evidence"),
 ending:L("这一生，你改变了什么？","WHAT DID YOU ACTUALLY CHANGE?"),
 earned:L("成果报告","YOUR CASE REPORT"),strong:L("漂亮逆转","A decisive win"),cost:L("险中争取到一线机会","A narrow victory"),perfect:L("完美反击","A perfect reversal"),
 missingProof:L("公开的材料还不够完整。你迫使对方暂停行动，但后续仍需补齐证据。","Your evidence was incomplete. You forced a pause, but must finish the investigation."),
 missingAllies:L("你争取到公开谈判的机会，但支持者还不够多。下一步需要更多人站出来。","You won a public hearing, but not enough people stood with you. More support is needed."),
 missingLeverage:L("对手暂时让步，但你的实际控制权还不足以让他们彻底退出。","The opponent backs down for now, but you lack the leverage to keep them out for good."),
 strongBecause:L("你的准备足够充分，最终一击真正奏效。","Your earlier decisions gave your final move real force."),
 perfectBecause:L("你找到隐藏证据、建立了盟友，也有足够的调查材料，一举逆转局面。","You found the hidden evidence, built an alliance, and brought proof strong enough to turn everything around."),
 recap:L("关键行动","DECISIVE ACTIONS"),replay:L("换一种打法","Try another approach"),
 another:L("体验另一段人生","Another life"),share:L("分享结局","Share this ending"),
 galleryNote:L("只记录这一版真实解锁的结局。","Only outcomes earned in this edition are counted."),
 collected:L("收藏了一张结局明信片","ENDING POSTCARD UNLOCKED"),partialDesc:L("这段人生仍有美好瞬间，但你的收获分得太散。试试让同一种收获攒到 3 点，看看结局如何改变。","Your journey had its bright moments, but your strengths were spread thin. Build one of them to 3 to change your ending."),costBecause:L("如果更多选择汇向同一项收获，这一生就能走到它的结局。","If more of your choices gathered the same strength, this life could reach its ending."),notCollected:L("再多一点线索，你就能彻底逆转","Find more evidence to earn a decisive ending"),goal:L("整段人生攒得最多的那一项至少 3 点，才能彻底获胜","Your top strength across the whole life needs at least 3 to succeed decisively")
};
Object.assign(Q,{
 hero:L("有人把五种人生，寄给了你。","Someone mailed you five lives."),
 // First play (vip-firstplay-fixes E1): the headline, then the goal in one short line, then the button. The longer story
 // intro was cut; each life teaches its own rules in play.
 intro:L("过完五种，你就知道寄信的人是谁。","Live all five, and you'll know who sent them."),
 tiny:L("选一种人生就能开始","CHOOSE A LIFE TO BEGIN"),
 choice:L("接下来，你想怎么活？","WHAT HAPPENS NEXT?"),
 stake:L("这一生的心愿","THE LIFE YOU WANT"),
 next:L("接下来会怎样","See what happens next"),
 endingNext:L("揭晓这一生","See how it ends"),
 reveal:L("迎接惊喜","See the surprise"),
 sealed:L("你以为今天已经够精彩了……","You thought this day couldn't get any better..."),
 twist:L("意想不到的下一幕","THE UNEXPECTED TURN"),
 result:L("这一刻，发生了什么","WHAT HAPPENED NEXT"),
 prior:L("刚才，你做到了","YOU MADE THIS HAPPEN"),
 secret:L("隐藏惊喜已发现","Hidden surprise discovered"),
 findSecret:L("发现隐藏彩蛋","Find a hidden surprise"),
 ending:L("这一生，你活成了什么样？","WHAT KIND OF LIFE DID YOU LIVE?"),
 earned:L("你的高光时刻","YOUR HIGHLIGHTS"),
 strong:L("精彩人生","A Life Worth Living"),
 cost:L("还差一口气","Not Quite There"),
 perfect:L("传奇人生","A Legendary Life"),
 recap:L("你亲手创造的瞬间","MOMENTS YOU CREATED"),
 replay:L("换条路再活一次","Live it differently"),
 galleryNote:L("每段人生都有好几种结局。换一条路走，故事真的会不一样。","Every life has several endings. Take a different path and the story really changes."),
 collected:L("你解锁了这一生的结局","ENDING UNLOCKED"),
 notCollected:L("这张明信片还差一点","This postcard is almost yours"),
 none:L("你的第一张明信片，还在等你。","Your first postcard is waiting."),
 skipStar:L("。别去找 ✦，或让这一项停在 3 点，否则会再次成为传奇结局。",". Skip the ✦ or stop at 3, or it turns Legendary again."),
 atlasStar:L("已收下传奇结局：之后想收其他明信片，别去找 ✦，或让最多的那一项停在 3 点。","Legendary collected: for the other postcards, skip the ✦ or keep your top strength at 3.")
});
// Collector's Edition: make the strength rule and the 80-postcard collection visible.
const V={
 kicker:L("平行人生 · 典藏版","ELSEWHERE · COLLECTOR'S EDITION"),
 atlas:L("人生图鉴","Life Atlas"),
 untouched:L("还没收下明信片：","No postcards yet: "),
 earlier:L("以前在这里收下的明信片","Postcards from earlier visits"),
 locked:L("开局「%o」· 让%r比另外两项都多","Opening “%o” · end with more %r than either other strength"),
 thisLife:L("这一生的明信片","THIS LIFE'S POSTCARDS"),
 isNew:L("新收下一张！","New postcard!"),
 isOld:L("这张已经收藏过","Already in your atlas"),
 notYet:L("这次没有收下明信片","No postcard this time"),
 nextTry:L("下一张可以试：","Try next: "),
 complete:L("这一生的 10 张明信片全部集齐。","All 10 postcards of this life collected."),
 almost:L("差一点：「%t」","Almost: “%t”"),
 finaleShort:L("你伸手去够它，可这一生攒下的%r还不够，这一幕停在了半路。","You reach for it, but this life hasn't built enough %r yet, and the moment stops halfway."),
 recapAlmost:L("这一生差一点就走到了这一步","This life fell just short of it"),
 shortBy:L("这一生分得太散：攒得最多的%r也只有 %m 点，至少要 3 点才能收下它的明信片。多选几次同一种收获就能做到。","This life was spread thin: your top strength, %r, had only %m; its postcard needs 3. Choose the same kind more often."),
 legendNeed:L("传奇结局需要：最多的那一项至少 4 点，并找到第 3–5 幕藏着的 ✦。","Legendary needs 4 of your top strength and the hidden ✦ in moments 3–5."),
 legendTokyo:L("传奇结局需要：「%a」或「%b」成为最多的一项并至少 4 点、另一项至少 2 点，并找到第 3–5 幕藏着的 ✦。","Legendary needs %a or %b as your top strength at 4, 2 of the other, and the hidden ✦ in moments 3–5."),
 starHelps:L("第 3–5 幕藏着的 ✦ 也能让%r +1。"," The hidden ✦ in moments 3–5 also adds +1 %r."),
 rule:L("玩法：每个选择会让「%a / %b / %c」其中一项 +1。结局跟随整段人生攒得最多的那一项（并列时看更晚的选择），它至少要 3 点，才能收下这一生的结局明信片。","How it works: every choice adds +1 to %a, %b or %c. Your ending follows the strength your whole life built most (a tie goes to your later choice), and it needs 3 to earn this life's postcard."),
 credits:L("音乐与授权","Music credits"),
 creditLine:L('《%t》 作者 <a href="https://incompetech.com/music/royalty-free/" target="_blank" rel="noopener noreferrer">Kevin MacLeod（incompetech.com）</a> · 采用 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> 授权','“%t” by <a href="https://incompetech.com/music/royalty-free/" target="_blank" rel="noopener noreferrer">Kevin MacLeod (incompetech.com)</a> · Licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>'),
 creditLineSB:L('《%t》 作者 <a href="https://www.scottbuckley.com.au/library/" target="_blank" rel="noopener noreferrer">Scott Buckley（scottbuckley.com.au）</a> · 采用 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> 授权','“%t” by <a href="https://www.scottbuckley.com.au/library/" target="_blank" rel="noopener noreferrer">Scott Buckley (scottbuckley.com.au)</a> · Licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>'),
 creditMono:L(' · 本版已转码为单声道 96 kbps',' · re-encoded to mono 96 kbps for this edition'),
 echoAhead:L("✧ 这一幕的选择，会在两幕之后回来找你。","✧ What you choose here comes back two moments later."),
 lifeAhead:L("✧ 到目前为止，你这一生攒得最多的是%r（%m 点）。结局会跟随最后最多的那一项。","✧ So far your life holds the most %r (%m). Your ending follows whichever strength ends highest."),
 leadsTo:L("通往%r结局","LEADS TO %r"),leadsLegend:L("通往传奇结局","LEADS TO LEGENDARY"),leadsAlmost:L("差一点","ALMOST"),
 variant:L("结局变奏 · %s","ENDING VARIANT · %s"),variantNew:L("新变奏","NEW VARIANT"),variants:L("变奏","Variants"),
 variantRule:L("每张明信片还有三种变奏，取决于你怎样走到它：「一心一意」（第 2–5 幕都选它）、「水到渠成」（最后一幕选了别的，它仍是最多的）、「绕路而归」（中途选过别的，最后一幕又回到它）。","Every postcard has three variants, set by how you reached it: Single-Hearted (moments 2–5 all chose it), Already Decided (your final pick went elsewhere, but it still led), The Long Way Round (you strayed in moments 2–4, then the finale came back to it)."),
 sketchSaved:L("✎ 这张明信片的草稿已收进图鉴：下次让这一项攒到 3 点，就能把它画完。","✎ A sketch of this postcard is now in your atlas: build that strength to 3 next time to finish it."),
 sketched:L("✎ 草稿","✎ SKETCH"),sketchNew:L("新草稿","NEW SKETCH"),sketchCount:L("✎ 草稿","✎ Sketches"),sketches:L("✎ 草稿：差一点抵达的明信片","✎ SKETCHES: POSTCARDS YOU NEARLY REACHED"),
 sketchAgain:L("✎ 这张明信片的草稿已经在图鉴里了：让这一项攒到 3 点，就能把它画完。","✎ This postcard's sketch is already in your atlas: build that strength to 3 to finish it."),
 inLife:L("平行人生里，你攒下的%r把你带到了这里：","In the life your %r built, this is where you arrived:"),
 echo:L("回响 · 第 %n 幕","ECHO · MOMENT %n"),
 ruleAmalfi:L("玩法：每个选择会让「%a / %b / %c」其中一项 +1。结局跟随整段人生攒得最多的那一项（并列时看更晚的选择）。这一生没有失败结局，每条路都能收下明信片。","How it works: every choice adds +1 to %a, %b or %c. Your ending follows the strength your whole life built most (a tie goes to your later choice). This life has no bad ending; every path earns a postcard.")
};
// The nine tracks dream-audio.js plays (files in music/), in world order; one attribution line each.
// [title, author (km Kevin MacLeod, sb Scott Buckley), re-encoded copy]
const MUSIC=[["Carefree","km",1],["Backbay Lounge","km"],["Zazie","km"],["Firefly","sb"],["Space Jazz","km"],["Moonlight Beach","km"],["Borealis","sb"],["The Show Must Be Go","km"],["Spy Glass","km"]];
const creditsHtml=()=>MUSIC.map(([t,by,mono])=>'<span class="music-track">'+fill(T(by==="sb"?V.creditLineSB:V.creditLine),{t:esc(t)})+(mono?T(V.creditMono):"")+'</span>').join("");
const fill=(s,map)=>String(s).replace(/%(\w)/g,(m,k)=>k in map?map[k]:m);
const TEASE={tokyo:{2:L("灯光还亮着，可后台有人正在改写你的今晚……","The lights are still on, but someone backstage is rewriting your night..."),4:L("倒计时开始了，可这场演出的剧本还不在你手里……","The countdown has started, but the script for this show still isn't yours...")}};
let lang=(()=>{const q=new URLSearchParams(location.search).get("lang");if(q==="zh"||q==="en"){try{localStorage.setItem("morrowwish.language",q)}catch{}return q}
try{const x=localStorage.getItem("morrowwish.language");if(x==="zh"||x==="en")return x}catch{}
// No saved choice: Chinese, the homepage's own first-visit default (public/lang.js), so the game opens in the homepage's language (bar C).
return "zh"})();
const T=v=>Array.isArray(v)?v[lang==="zh"?0:1]:v;
const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const Qe=k=>esc(T(Q[k])), $=s=>document.querySelector(s);
const STORAGE="elsewhere_life_gallery_v5";
let gallery=(()=>{try{return JSON.parse(localStorage.getItem(STORAGE)||"{}")}catch{return {}}})();
if(!gallery||typeof gallery!=="object"||Array.isArray(gallery))gallery={};
// Variants and near-miss sketches have their own keys, so the v5 postcard save keeps its format.
const VAR=window.ELSEWHERE_VARIANTS,VARIANT_STORAGE="elsewhere_life_variants_v1",SKETCH_STORAGE="elsewhere_life_sketches_v1";
const loadMap=k=>{try{const v=JSON.parse(localStorage.getItem(k)||"{}");return v&&typeof v==="object"&&!Array.isArray(v)?v:{}}catch{return {}}};
const variants=loadMap(VARIANT_STORAGE),sketches=loadMap(SKETCH_STORAGE);
const listOf=(map,id,max)=>[...new Set(Array.isArray(map[id])?map[id]:[])].filter(x=>Number.isInteger(x)&&x>=0&&x<max);
const variantsFound=id=>listOf(variants,id,30),sketchesFound=id=>listOf(sketches,id,9).filter(n=>VAR.sketches[id]?.[n]);
function remember(map,key,id,code){const have=listOf(map,id,Infinity);if(have.includes(code))return false;map[id]=[...have,code];try{localStorage.setItem(key,JSON.stringify(map))}catch{}return true}
let state=null,lastWorld=null;
const uid=()=>globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random().toString(36).slice(2);
const tracked=()=>false&&!window.MWGamePix&&navigator.globalPrivacyControl!==true&&navigator.doNotTrack!=="1"&&!["qa","rpgDev","developer","autodev"].some(k=>new URLSearchParams(location.search).has(k));
const visitor=(()=>{if(!tracked())return "";try{return localStorage.getItem("arcade-visitor-v2")||uid()}catch{return ""}})();
function track(event,data={}){
 if(!tracked())return;
 if(event==="world_open")window.arcadeMetric?.("game_start");
 if(event==="life_completed")window.arcadeMetric?.("game_complete");
 if(event==="life_restarted")window.arcadeMetric?.("retry");
 if(event==="share_clicked")window.arcadeMetric?.("share_clicked");
 const payload={event,world:state?.id||"",edition:"life-v5",scenes:5,visitor,runId:state?.runId||"",session:state?.session||"",...data};
 if(!visitor)return;
 try{
  const body=JSON.stringify(payload);
  if(!navigator.sendBeacon?.("/elsewhere/_collect-disabled",new Blob([body],{type:"text/plain;charset=UTF-8"})))
   fetch("/elsewhere/_collect-disabled",{method:"POST",headers:{"Content-Type":"text/plain"},body,keepalive:true}).catch(()=>{});
 }catch{}
}
const story=id=>CASES[id],meta=id=>META.find(x=>x.id===id);
const types=["proof","allies","leverage"];
function node(){
 if(!state)return null;
 const c=story(state.id);
 if(state.stage===0)return c.intro;
 if(state.stage===4)return {...c.finale,choices:c.finale.routeChoices?.[state.route]||c.finale.choices};
 return c.paths[state.route][state.stage-1];
}
// Each life deals its own on-screen order for every scene, so no slot can be learned as a strength.
function shuffled(){const o=[0,1,2];for(let k=2;k>0;k--){const j=Math.floor(Math.random()*(k+1));[o[k],o[j]]=[o[j],o[k]]}return o}
function isDream(id=state?.id){return !!story(id)}
function localResource(kind,id=state?.id){return window.ELSEWHERE_VIBES?.[id]?.stats?.[kind]||Q[kind]}
const resName=(kind,id)=>esc(T(localResource(kind,id)));
function found(id){return [...new Set(Array.isArray(gallery[id])?gallery[id]:[])].filter(x=>Number.isInteger(x)&&x>=0&&x<=9).sort((a,b)=>a-b)}
function endingAt(id,n){return n===9?story(id).rare:window.ELSEWHERE_ROUTE_ENDINGS?.[id]?.[Math.floor(n/3)]?.[n%3]}
// Postcard n (route*3+strength) is reached by opening with intro choice `route` and ending with that strength
// strictly highest (with 5 picks that means at least 3, so the 3-point rule holds too).
function slotHint(id,n,warn=true){
 const c=story(id),r=Math.floor(n/3),kind=types[n%3];
 // Once the Legendary is owned, 4 + ✦ would only repeat it (Tokyo: never with a leverage top).
 const text=fill(T(V.locked),{o:esc(T(c.intro.choices[r].title)),r:resName(kind,id)});
 return text+(warn&&found(id).includes(9)&&!(id==="tokyo"&&kind==="leverage")?esc(T(Q.skipStar)):"");
}
// The ending follows the strength the whole life built most; a tie goes to the latest pick among the tied.
function outcome(scores,gains,secret,id=state.id){
 const max=Math.max(...types.map(t=>scores[t])),tied=types.filter(t=>scores[t]===max);
 const kind=[...gains].reverse().find(g=>tied.includes(g))||tied[0],m=scores[kind];
 const rare=m>=4&&secret&&(id!=="tokyo"||(scores.proof>=2&&scores.allies>=2));
 // Amalfi explicitly promises a carefree life: never a losing ending.
 return {kind,m,quality:rare?"perfect":(id==="amalfi"||m>=3)?"strong":"cost"};
}
function legendText(id){return id==="tokyo"?fill(T(V.legendTokyo),{a:resName("proof",id),b:resName("allies",id)}):esc(T(V.legendNeed))}
function nextHint(id,route){
 const have=found(id),order=[0,1,2].map(k=>route*3+k).concat([0,1,2,3,4,5,6,7,8].filter(n=>Math.floor(n/3)!==route),[9]);
 const n=order.find(x=>!have.includes(x));
 return n===undefined?null:n===9?legendText(id):slotHint(id,n);
}
function resolve(){
 if(!state||state.history.length!==5)return null;
 const route=state.route;
 const {kind,m:momentum,quality}=outcome(state.scores,state.history.map(c=>c.gain),state.secret),choice=types.indexOf(kind);
 const endings=window.ELSEWHERE_ROUTE_ENDINGS?.[state.id];
 if(!Array.isArray(endings?.[route])||!endings[route][choice])throw Error("Missing unique ending for "+state.id+"/"+route+"/"+choice);
 const rare=quality==="perfect",n=rare?9:route*3+choice;
 const entry=rare?story(state.id).rare:endings[route][choice];
 const vibe=window.ELSEWHERE_VIBES?.[state.id];
 const detail=quality==="cost"?Q.costBecause:quality==="perfect"?(vibe?.rare||Q.perfectBecause):(vibe?.quality||Q.strongBecause);
 return {n,kind,momentum,quality,entry,detail,route,choice};
}
// The variant is how the life reached postcard n's winning strength: moments 2–5 all on it, a final pick elsewhere,
// or a stray in moments 2–4 before the finale came back to it. Each postcard has its own line for each.
function variantOf(top,n){
 const h=state.history,stray=h.slice(1,4).find(c=>c.gain!==top);
 const kind=h[4].gain!==top?"destined":stray?"longway":"single";
 const pick=kind==="single"?h[1]:kind==="destined"?h[4]:stray;
 return {kind,index:VAR.kinds.indexOf(kind),line:fill(esc(T(VAR.worlds[state.id][n][kind])),{c:esc(T(pick.title))})};
}
// A near-miss earns the pencil sketch of the postcard it was reaching for: its own written card, kept in the atlas.
const sketchText=(id,n)=>VAR.sketches[id]?.[n]?esc(T(VAR.sketches[id][n])):"";
// Amalfi lives always earn a postcard, so it keeps no sketch count. Sketches stay in the collection after their
// postcard is earned, and a postcard owned first never gets one, so the count has no fixed total.
const sketchCount=id=>VAR.sketches[id]?' · '+esc(T(V.sketchCount))+' '+sketchesFound(id).length:'';
function sketchCard(id,n,fresh){
 return '<div class="sketch-card"><b>'+esc(T(V.sketched))+' · '+esc(T(endingAt(id,n)[0]))+(fresh?' · '+esc(T(V.sketchNew)):'')+'</b><p>'+sketchText(id,n)+'</p></div>';
}
function variantChips(id,n){
 const have=variantsFound(id);
 return '<p class="variant-chips">'+esc(T(V.variants))+' · '+VAR.kinds.map((k,s)=>have.includes(n*3+s)?'<b>'+esc(T(VAR.names[k]))+'</b>':'<span>'+(lang==="zh"?"？":"?")+'</span>').join(" · ")+'</p>';
}
function badge(kind){
 return '<span class="case-gain '+kind+'">'+esc(T(localResource(kind)))+" +1"+'</span>';
}
function counters(){
 return '<div class="case-resources" aria-label="'+(lang==="zh"?"人生收获":"Life experiences")+'">'+types.map(t=>'<span>'+esc(T(localResource(t)))+' <b>'+state.scores[t]+'</b></span>').join("")+'</div>';
}
function closeToTop(){
 if(window.MWGamePix||document.documentElement.classList.contains("mw-fs-active")){
  const scroller=document.querySelector("main");
  if(scroller)scroller.scrollTop=0;
  const scene=document.querySelector("#game:not([hidden]) .scene-body");
  if(scene)scene.scrollTop=0;
 }
 window.scrollTo({top:0,behavior:"instant"});
}
const sky=(a,b)=>'<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#71d5d5"/><stop offset="1" stop-color="#196f9c"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="22"/></filter></defs><rect width="900" height="540" fill="url(#sky)"/>';
function art(id){
 let s="",defs="";
 const mount=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
 const windowGrid=(x,y,c)=>Array.from({length:c},(_,i)=>'<rect x="'+(x+(i%3)*19)+'" y="'+(y+Math.floor(i/3)*28)+'" width="11" height="17" rx="2" fill="#f9e7bd"/>').join("");
 if(id==="amalfi"){
 defs=sky("#a67cbf","#ffd6a3");
 s='<circle cx="709" cy="137" r="69" fill="#fff1bd"/><path d="M0 270Q170 176 344 241T900 220V540H0Z" fill="#608f9b"/><path d="M0 337Q225 273 432 351T900 310V540H0Z" fill="#2b819d"/><path d="M0 404Q255 368 433 404T900 385V540H0Z" fill="#1884aa"/><path d="M0 540V195Q93 168 167 216T380 178L455 540Z" fill="#4c7582"/>';
 for(let i=0;i<11;i++){let x=14+(i*31)%380,y=172+Math.floor(i/4)*60;s+='<rect x="'+x+'" y="'+y+'" width="54" height="74" rx="4" fill="'+["#ffdec8","#f9c8ac","#f0dacd"][i%3]+'"/><path d="M'+(x-4)+' '+y+'l31-30 31 30" fill="#b88289"/>'+windowGrid(x+6,y+15,3);}
 s+='<path d="M0 462Q220 419 460 471T900 441V540H0Z" fill="#c9ae93"/><path d="M0 491H900" stroke="#e8d1b0" stroke-width="14"/><path d="M40 540V357M223 540V357" stroke="#ffdfc2" stroke-width="24"/><path d="M13 354q113-85 237 0" fill="none" stroke="#ffdfc2" stroke-width="25"/><circle cx="315" cy="394" r="36" fill="#f5cbb2"/><path d="M260 447q48-43 100 0v65H260z" fill="#fff4e6"/><g fill="#d25587">'+Array.from({length:13},(_,i)=>'<circle cx="'+(38+(i*37)%850)+'" cy="'+(450+(i*17)%60)+'" r="'+(9+i%3*4)+'"/>').join("")+'</g><g fill="#f1d15e">'+Array.from({length:9},(_,i)=>'<circle cx="'+(55+i*42)+'" cy="'+(340+(i%2)*29)+'" r="12"/>').join("")+'</g>';
 }else if(id==="paris"){
 defs=sky("#957eb2","#ffd3c6");
 s='<circle cx="737" cy="116" r="58" fill="#fff1cc"/><path d="M0 300L91 255l74 33 66-86 85 85 101-30 85 40 65-59 93 30 108-60 132 45V540H0Z" fill="#a482aa"/>';
 for(let i=0;i<10;i++){let x=i*100-20,y=263+(i%3)*31;s+='<rect x="'+x+'" y="'+y+'" width="106" height="'+(540-y)+'" fill="'+["#d9adad","#ba94a2","#efc5bb"][i%3]+'"/><path d="M'+(x-5)+' '+y+'l60-49 60 49" fill="#8b718e"/>'+windowGrid(x+18,y+29,9);}
 s+='<path d="M580 357l49-236 45 236M599 263h56M610 207h34" stroke="#6c5a78" stroke-width="10" fill="none"/><rect x="39" y="331" width="290" height="116" rx="17" fill="#842f5e"/><path d="M27 342h315" stroke="#eaa4af" stroke-width="26" stroke-dasharray="27 15"/><rect x="92" y="414" width="141" height="13" rx="4" fill="#e6be9e"/><path d="M159 425v89" stroke="#f6d4b1" stroke-width="12"/><path d="M0 492q350-47 900 0v48H0Z" fill="#b78c9b"/><g fill="#f6c4bf">'+Array.from({length:11},(_,i)=>'<circle cx="'+(i*93+18)+'" cy="'+(480+(i%2)*14)+'" r="'+(8+i%3*3)+'"/>').join("")+'</g><path d="M39 86Q300 169 580 75" stroke="#fff4c9" stroke-width="3" fill="none" stroke-dasharray="2 18"/>';
 }else if(id==="tokyo"){
 defs=sky("#201b4d","#bd5fa1");
 s='<circle cx="733" cy="105" r="64" fill="#ffc0e9" opacity=".55" filter="url(#glow)"/><path d="M0 317L43 260h85v-93h86v128h73v-175h101v155h91v-145h105v142h92v-90h103v130h120V540H0Z" fill="#292958"/>';
 for(let i=0;i<21;i++){let x=10+i*42,y=176+(i%4)*25;s+='<rect x="'+x+'" y="'+y+'" width="22" height="13" rx="2" fill="'+(i%2?"#eb84ff":"#6de6ed")+'" opacity=".85"/>';}
 s+='<path d="M320 38L442 340H277Z" fill="#ec78d1" opacity=".23"/><path d="M720 20L461 345H604Z" fill="#8effd8" opacity=".23"/><path d="M0 384Q450 340 900 385V540H0Z" fill="#1d1d49"/><rect x="188" y="324" width="525" height="87" rx="9" fill="#c653ba"/><rect x="221" y="339" width="460" height="53" fill="#392352"/><path d="M0 478h900" stroke="#e578d1" stroke-width="16"/><g fill="#171837">'+Array.from({length:44},(_,i)=>'<circle cx="'+(i*53%902)+'" cy="'+(460+(i*19%73))+'" r="'+(13+i%3*3)+'"/>').join("")+'</g><path d="M405 398v-108m-32 121l32-43 29 43" stroke="#ffe2b8" stroke-width="15" stroke-linecap="round"/><circle cx="405" cy="268" r="26" fill="#ffe2b8"/><path d="M377 259q27-46 53-1" stroke="#2a2647" stroke-width="19"/>';
 }else if(id==="iceland"){
 defs=sky("#172d52","#6989a8");
 s='<path d="M0 175Q203-29 398 157T900 68" stroke="#66ffca" stroke-width="80" opacity=".34" fill="none"/><path d="M0 80Q270 239 490 40T900 110" stroke="#c88fff" stroke-width="65" opacity=".32" fill="none"/><path d="M0 359l152-173 123 103 152-173 167 205 168-159 138 150v228H0Z" fill="#b4d2d4"/><path d="M0 402l190-118 121 131 179-171 155 179 132-123 123 97v143H0Z" fill="#5b899e"/><path d="M0 457q260-45 463 12t437-18v89H0Z" fill="#e0e9e7"/><path d="M454 459V317l130-92 147 92v142Z" fill="#334f64"/><path d="M436 318l147-111 169 111" fill="#f1e4d3"/><rect x="515" y="340" width="155" height="102" fill="#f2bd82"/><path d="M592 336v110" stroke="#466076" stroke-width="12"/><circle cx="778" cy="149" r="5" fill="#fff"/><g fill="#fff">'+Array.from({length:23},(_,i)=>'<circle cx="'+(i*137%890)+'" cy="'+(i*83%215)+'" r="'+(i%2+2)+'"/>').join("")+'</g>';
 }else if(id==="maldives"){
 defs=sky("#7ad7e1","#fff3cb");
 s='<circle cx="761" cy="105" r="63" fill="#fff6bd"/><path d="M0 280Q250 249 480 286T900 262V540H0Z" fill="url(#sea)"/><path d="M0 364Q230 343 446 378T900 346" stroke="#c4fff0" stroke-width="10" fill="none"/><path d="M0 439Q220 418 500 450T900 416" stroke="#9de9e0" stroke-width="9" fill="none"/><path d="M0 507Q255 478 531 511T900 479" stroke="#c0f4e6" stroke-width="7" fill="none"/><path d="M0 540V385q143-53 255 0v155Z" fill="#f9e6b2"/><rect x="326" y="310" width="277" height="108" rx="10" fill="#f8d9aa"/><path d="M300 316l158-105 169 105Z" fill="#bd956f"/><path d="M358 414v126m215-126v126" stroke="#8d6e63" stroke-width="16"/><rect x="414" y="340" width="111" height="73" rx="9" fill="#78bac0"/><path d="M457 340v74" stroke="#f9dfb7" stroke-width="10"/><path d="M130 420Q200 255 233 193" stroke="#926956" stroke-width="25" fill="none"/><path d="M234 195q-150-74-203-7m203 7q-53-118 45-140m-45 140q116-104 150-39m-150 39q148 4 156 89" stroke="#3eaa87" stroke-width="32" fill="none" stroke-linecap="round"/><path d="M220 447h680" stroke="#f0dfbf" stroke-width="17"/>';
 }else if(id==="swiss"){
 defs=sky("#84bbdc","#fff1d5");
 s='<circle cx="733" cy="112" r="67" fill="#fff6c6"/><path d="M0 384L151 140l105 145 148-215 172 274 124-218 200 259v155H0Z" fill="#dce9ec"/><path d="M0 411l180-200 99 144 125-212 165 229 127-176 204 224v120H0Z" fill="#7aa4b5"/><path d="M0 450Q240 386 430 442T900 410V540H0Z" fill="#8ab6a7"/><path d="M0 490q270-51 510-3t390-33v86H0Z" fill="#577e83"/><path d="M40 381q370-30 820-56" fill="none" stroke="#735e62" stroke-width="31"/><path d="M40 381q370-30 820-56" fill="none" stroke="#e6d6c3" stroke-width="10"/><path d="M156 362L235 302h404l84 44v56H156Z" fill="#ab4047"/><rect x="232" y="322" width="385" height="42" fill="#f1c57f"/><g fill="#416a86">'+Array.from({length:7},(_,i)=>'<rect x="'+(244+i*55)+'" y="327" width="40" height="28" rx="4"/>').join("")+'</g><path d="M156 399h567" stroke="#593f52" stroke-width="19"/><path d="M0 520q260-58 540-8t360-19" fill="none" stroke="#a9d2a5" stroke-width="18"/>';
 }

 if(id==="moon"){
  defs=sky("#101b3f","#3d4c87");
  s='<circle cx="701" cy="127" r="85" fill="#2e70b5" stroke="#a1dfed" stroke-width="5"/><path d="M669 71q40-20 55 18l-13 27q-33-3-31 25l-35-8q-30-48 24-62" fill="#6ec4a0" opacity=".95"/><path d="M733 167q-37 34-62 14l-12-32 36-3 35 12" fill="#81cba5"/><circle cx="679" cy="97" r="19" fill="#e7fbff" opacity=".8"/><path d="M0 385Q245 314 460 370T900 339V540H0Z" fill="#b3b7cf"/><path d="M0 445Q275 395 505 459T900 408V540H0Z" fill="#8e94b8"/><path d="M38 490q180-55 334-6t360-13" fill="none" stroke="#d8d5e2" stroke-width="15"/>';
  for(let i=0;i<32;i++){let x=(i*113+47)%900,y=(i*59+17)%260;s+='<circle cx="'+x+'" cy="'+y+'" r="'+(i%4===0?2.6:1.3)+'" fill="#eff7ff" opacity="'+(.55+(i%3)*.13)+'"/>'}
  s+='<path d="M140 399q5-143 146-143 145 0 149 143" fill="#9bcbec" opacity=".85" stroke="#e3f2ff" stroke-width="9"/><rect x="140" y="387" width="298" height="72" rx="8" fill="#fff2df"/><path d="M187 385q7-97 95-97 91 0 100 97" fill="#c8edf5" stroke="#f2fbfe" stroke-width="6"/><rect x="240" y="388" width="62" height="71" fill="#85a3c6"/><rect x="247" y="400" width="47" height="50" fill="#e4f5fa"/><path d="M435 440l115-86 90 85" fill="#ffdfbd" stroke="#eef4ff" stroke-width="6"/><rect x="488" y="396" width="113" height="61" rx="7" fill="#f2e4d6"/><rect x="509" y="408" width="72" height="24" rx="5" fill="#a1d8e2"/><path d="M0 500Q420 474 900 515" fill="none" stroke="#e5e1ed" stroke-width="12"/>';
 }
 if(id==="monday"){
  defs=sky("#8b8bd2","#f8c9de");
  s='<circle cx="757" cy="114" r="69" fill="#ffe8a3"/><path d="M0 394Q228 344 460 388T900 356V540H0Z" fill="#acbaaf"/><path d="M0 442Q235 404 505 457T900 419V540H0Z" fill="#8aa79a"/>';
  for(let i=0;i<13;i++){let x=(i*181+38)%900,y=(i*61+32)%270;s+='<circle cx="'+x+'" cy="'+y+'" r="'+(i%3===0?3:1.3)+'" fill="#fff4d8"/>'}
  for(let i=0;i<4;i++){let x=14+i*192;let y=340+(i%2)*20;s+='<rect x="'+x+'" y="'+(y-120)+'" width="140" height="235" rx="5" fill="'+["#e8afbd","#b6c9d8","#eacb9c","#b2b3d6"][i]+'"/><path d="M'+(x-10)+' '+(y-120)+'l80-78 80 78z" fill="'+["#ad6f94","#6f96a9","#c78590","#8177b3"][i]+'"/><rect x="'+(x+55)+'" y="'+(y+33)+'" width="30" height="80" rx="12" fill="#6e6783"/>'+[0,1,2,3].map(j=>'<rect x="'+(x+20+(j%2)*65)+'" y="'+(y-93+Math.floor(j/2)*72)+'" width="35" height="49" rx="12" fill="#fff0c0"/>').join("")}
  s+='<path d="M734 400V215" stroke="#6f6381" stroke-width="13"/><circle cx="734" cy="219" r="92" fill="#fff6dd" stroke="#c07d9c" stroke-width="16"/><path d="M734 161v57l37 22" fill="none" stroke="#726c93" stroke-width="13" stroke-linecap="round"/><circle cx="734" cy="218" r="9" fill="#c8839b"/><path d="M0 500q255-50 510-10t390-22" fill="none" stroke="#fce5ce" stroke-width="21"/>';
  s+='<g fill="#faf5fd" opacity=".95"><ellipse cx="176" cy="104" rx="99" ry="36"/><ellipse cx="223" cy="81" rx="56" ry="42"/><ellipse cx="136" cy="80" rx="55" ry="38"/></g><path d="M145 112h95" stroke="#efabd2" stroke-width="8"/>';
 }
 const unique=(defs+s).replaceAll('id="sky"','id="sky-'+id+'"').replaceAll("url(#sky)","url(#sky-"+id+")").replaceAll('id="sea"','id="sea-'+id+'"').replaceAll("url(#sea)","url(#sea-"+id+")");
 return '<svg class="dream-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+unique+'</svg>';
}

function parkSettings(){
 const dock=document.getElementById("mw-game-settings"),header=$(".top-right");
 if(dock&&header&&dock.parentElement!==header)header.appendChild(dock);
 placeMenu();
}
function placeStorySettings(section){
 const dock=document.getElementById("mw-game-settings"),host=$(section+" .game-tools");
 if(dock&&host&&dock.parentElement!==host)host.appendChild(dock);
 placeMenu();
}
// During play the toolbar (language, music, sound, share, fullscreen) folds into one 44 px menu button beside it.
let menuBtn=null;
function placeMenu(){
 const dock=document.getElementById("mw-game-settings");if(!dock)return;
 if(!menuBtn){menuBtn=document.createElement("button");menuBtn.type="button";menuBtn.className="play-menu";menuBtn.setAttribute("aria-expanded","false");
  menuBtn.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="currentColor"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg>';
  menuBtn.addEventListener("click",()=>{const open=!document.body.classList.contains("menu-open");document.body.classList.toggle("menu-open",open);menuBtn.setAttribute("aria-expanded",String(open))})}
 menuBtn.setAttribute("aria-label",T(Q.menu));
 if(menuBtn.nextElementSibling!==dock)dock.before(menuBtn);
}
function setPlaying(on){document.body.classList.toggle("is-playing",on);document.body.classList.remove("menu-open");menuBtn?.setAttribute("aria-expanded","false");placeMenu()}
function renderHome(){
 state=null;window.DreamAudio?.setWorld("home");
 history.replaceState({}, "", "/elsewhere/"+(window.MWGamePix?"?platform=gamepix&delivery=hosted&lang="+lang:(lang==="zh"?"?lang=zh":"")));
 parkSettings();
 $("#home").hidden=false;$("#game").hidden=true;$("#ending").hidden=true;
 $("#game").replaceChildren();$("#ending").replaceChildren();
 window.ElsewhereLife?.close();document.body.classList.remove("is-life");setPlaying(false);const lifeEl=$("#life");if(lifeEl){lifeEl.hidden=true;lifeEl.replaceChildren()}
 // Lives rebuilt as played stories keep their endings in their own save; the atlas counts both kinds.
 const lifeAlbum=id=>window.ElsewhereLife?.has(id)?window.ElsewhereLife.album(id,lang):null;
 // Postcards collected before a world became a played story stay in the atlas and in the count.
 const foundCount=id=>lifeAlbum(id)?lifeAlbum(id).found+found(id).length:found(id).length,slots=id=>lifeAlbum(id)?lifeAlbum(id).total+found(id).length:10;
 const unlocked=META.reduce((n,m)=>n+foundCount(m.id),0),atlasTotal=META.reduce((n,m)=>n+slots(m.id),0);
 const untouched=META.filter(m=>!foundCount(m.id)).map(m=>esc(T(m.name)));
 const galleryHtml=META.map(m=>{
  const life=lifeAlbum(m.id);
  if(life){const old=found(m.id).filter(n=>endingAt(m.id,n));if(!life.found&&!old.length)return "";
   return '<details class="album-world"><summary><span>'+esc(T(m.name))+'</span><b>'+foundCount(m.id)+' / '+slots(m.id)+'</b></summary><div class="album-world-cards">'+life.items.map(x=>x.got?
   '<div class="album-card"><span>'+esc(T(m.place))+(x.secret?' · ✦':'')+'</span><strong>'+esc(x.t)+'</strong>'+(x.stars?'<p>'+"★".repeat(x.stars)+'</p>':'')+'</div>':
   '<div class="album-slot is-locked"><span>'+esc(T(m.place))+(x.secret?' · ✦':'')+'</span><small>'+esc(x.hint)+'</small></div>').join("")+
   (old.length?'<p class="atlas-note">'+esc(T(V.earlier))+'</p>'+old.map(n=>'<div class="album-card"><span>'+esc(T(m.place))+' · '+(n===9?Qe("perfect"):('#'+String(n+1)))+'</span><strong>'+esc(T(endingAt(m.id,n)[0]))+'</strong><p>'+esc(T(endingAt(m.id,n)[1]))+'</p></div>').join(""):'')+'</div></details>'}
  const nums=found(m.id);
  if(!nums.length)return "";
  return '<details class="album-world"><summary><span>'+esc(T(m.name))+'</span><b>'+nums.length+' / 10 · '+esc(T(V.variants))+' '+variantsFound(m.id).length+' / 30'+sketchCount(m.id)+'</b></summary><div class="album-world-cards">'+(nums.includes(9)&&nums.length<10?'<p class="atlas-note">'+esc(T(Q.atlasStar))+'</p>':'')+Array.from({length:10},(_,n)=>{
   const ending=endingAt(m.id,n),label=esc(T(m.place))+' · '+(n===9?Qe("perfect"):('#'+String(n+1)));
   if(nums.includes(n)&&ending)return '<div class="album-card"><span>'+label+'</span><strong>'+esc(T(ending[0]))+'</strong><p>'+esc(T(ending[1]))+'</p>'+variantChips(m.id,n)+'</div>';
   return '<div class="album-slot is-locked"><span>'+label+'</span>'+(sketchesFound(m.id).includes(n)&&ending?'<strong class="sketch-title">'+esc(T(V.sketched))+' · '+esc(T(ending[0]))+'</strong><em class="sketch-caption">'+sketchText(m.id,n)+'</em>':'')+'<small>'+(n===9?'✦ '+legendText(m.id):slotHint(m.id,n,false))+'</small></div>';
  }).join("")+'</div></details>';
 }).join("")+(unlocked&&untouched.length?'<p class="atlas-untouched">'+esc(T(V.untouched))+untouched.join(lang==="zh"?"、":", ")+'</p>':"");
 // Sketches from worlds with no postcard yet (worlds with postcards show theirs in the slots above).
 const sketchOnly=META.filter(m=>!foundCount(m.id)).flatMap(m=>sketchesFound(m.id).filter(n=>endingAt(m.id,n)).map(n=>'<p>'+esc(T(m.place))+' · '+esc(T(endingAt(m.id,n)[0]))+'<em class="sketch-caption">'+sketchText(m.id,n)+'</em><small>'+slotHint(m.id,n,false)+'</small></p>')).join("");
 const sketchHtml=sketchOnly?'<div class="album-sketches"><strong>'+esc(T(V.sketches))+'</strong>'+sketchOnly+'</div>':'';
 $("#home").innerHTML='<div class="intro"><span class="kicker">'+esc(T(V.kicker))+'</span><h1>'+Qe("hero")+'</h1><p>'+Qe("intro")+'</p><div class="intro-actions">'+(window.ElsewhereLife?.has("moon")?(sb=>sb?'<button class="big-btn" data-world="'+sb.id+'">'+esc(sb.label)+'</button>':'<button class="big-btn" data-world="moon">'+Qe("checkin")+'</button>')(window.ElsewhereThread?.startButton?.(lang))+(META.length>1?'<button type="button" class="soft-link" data-random>'+Qe("random")+' ↗</button>':''):'<button class="big-btn" data-random>'+Qe("random")+' ↗</button>')+'<a class="soft-link" href="#lives">'+Qe("explore")+' ↓</a></div><small>'+Qe("tiny")+'</small>'+(window.ElsewhereThread?'<p class="ew-today"><a href="#letter">'+esc(window.ElsewhereThread.todayLine(lang))+' ↓</a></p>':'')+'<div class="home-audio">'+(window.DreamAudio?.controls()||"")+'</div></div><div class="life-grid" id="lives">'+cardOrder().map(m=>'<button type="button" class="life-card" data-world="'+m.id+'" style="--accent:'+m.color+'"><div class="card-image">'+art(m.id)+'</div><span class="place">'+esc(T(m.place))+'</span><strong>'+esc(T(m.name))+'</strong>'+(window.ElsewhereThread?.hook(m.id,lang)?'<span class="hook">'+esc(window.ElsewhereThread.hook(m.id,lang))+'</span>':'')+'<span class="tease">'+esc(T(lifeCard(m.id)?.tease||story(m.id).mystery))+'</span><span class="card-foot">'+esc(T(lifeCard(m.id)?.tag||m.tag))+' <b>↗</b></span></button>').join("")+'</div>'+(window.ElsewhereThread?.lobbyHtml(lang)||'')+'<section class="album"><div class="album-head"><h2>'+esc(T(V.atlas))+'</h2><span>'+unlocked+' / '+atlasTotal+' '+Qe("saved")+'</span></div><div class="album-cards">'+(unlocked?galleryHtml:'<p>'+Qe("none")+'</p>')+sketchHtml+'</div><p class="case-gallery-note">'+Qe("galleryNote")+'</p></section><details class="vip-credits"><summary>'+esc(T(V.credits))+'</summary><p>'+creditsHtml()+'</p></details>';
 document.title=lang==="zh"?"平行人生 — Morrow Wish":"Elsewhere — Morrow Wish";window.DreamAudio?.sync();if(window.MWGamePix)closeToTop();
}
function openWorld(id,retry=false,push=true){
 if(!story(id))return;
 if(!SHOWN.includes(id)){renderHome();return}
 window.MWGamePix?.start();
 lastWorld=id;
 state={id,route:null,stage:0,selected:null,history:[],scores:{proof:0,allies:0,leverage:0},secret:false,seen:{},revealed:{},completed:false,runId:uid(),session:uid(),shuffle:[0,1,2,3,4].map(shuffled)};
 window.DreamAudio?.setWorld(id);
 if(retry)track("life_restarted",{world:id});
 track("world_open",{world:id,resume:false});
 $("#home").hidden=true;$("#game").hidden=false;$("#ending").hidden=true;setPlaying(true);
 if(push)history.pushState({world:id},"","/elsewhere/?world="+encodeURIComponent(id)+(window.MWGamePix?"&platform=gamepix&delivery=hosted&lang="+lang:(lang==="zh"?"&lang=zh":"")));
 // Lives rebuilt as played stories (the Moon first) run in their own section; the dream-life flow stays for the rest.
 const lifeEl=$("#life");
 if(lifeEl&&window.ElsewhereLife?.has(id)){state.life=true;$("#game").hidden=true;lifeEl.hidden=false;document.body.classList.add("is-life");window.ElsewhereLife.open(id,lifeEl,{lang:()=>lang,track,art});closeToTop();document.title=T(meta(id).name)+" — Elsewhere";return}
 renderStage();closeToTop();document.title=T(meta(id).name)+" — Elsewhere";
}
function randomWorld(){
 const list=META.filter(x=>x.id!==lastWorld),chosen=list[Math.floor(Math.random()*list.length)]||META[0];
 openWorld(chosen.id);
}
function particles(){
 return '<div class="surprise-particles" aria-hidden="true">'+Array.from({length:16},(_,n)=>'<i style="--n:'+n+';--x:'+Math.round(Math.cos(n*2.4)*(90+n*9))+'px;--y:'+Math.round(Math.sin(n*2.4)*(90+n*8))+'px"></i>').join("")+'</div>';
}
function choiceHint(action,stage){
 const projected=state.scores[action.gain]+1;
 const label=esc(T(localResource(action.gain)));
 if(stage===4){
  // Preview where this final pick leads, given everything the life has built so far.
  const sc={...state.scores,[action.gain]:projected},o=outcome(sc,[...state.history.map(c=>c.gain),action.gain],state.secret);
  const top=esc(T(localResource(o.kind))),leads=o.quality==="perfect"?9:o.quality==="cost"?"almost":state.route*3+types.indexOf(o.kind);
  const verdict=o.quality==="perfect"?esc(T(V.leadsLegend)):o.quality==="cost"?esc(T(V.leadsAlmost))+' · '+top+' '+o.m+'/3':fill(T(V.leadsTo),{r:top})+' · '+top+' '+o.m;
  return '<small class="choice-impact '+(o.quality==="cost"?'is-short':o.kind===action.gain?'is-ready':'is-turn')+'" data-leads="'+leads+'">'+verdict+' · +1 '+label+'</small>';
 }
 return '<small class="choice-impact">+1 '+label+'</small>';
}
// Moments 4 and 5 echo the choice made two moments earlier (data in echoes.js).
function echoLine(i){
 const from=state.history[i-2],line=(i===3||i===4)&&from?window.ELSEWHERE_ECHOES?.[state.id]?.[state.route]?.[i-3]?.[from.index]:null;
 return line?'<p class="echo-line"><b>'+esc(fill(T(V.echo),{n:i-1}))+'</b> '+esc(T(line))+'</p>':'';
}
// Before the finale: name the strength the life leads with so far.
function lifeAhead(i){
 if(i!==4)return "";
 const o=outcome(state.scores,state.history.map(c=>c.gain),state.secret);
 return '<p class="turn-ahead">'+fill(T(V.lifeAhead),{r:esc(T(localResource(o.kind))),m:o.m})+'</p>';
}
function choiceTrail(){
 if(!state.history.length)return "";
 return '<div class="choice-trail" aria-label="'+(lang==="zh"?"你走过的路":"The path you chose")+'"><span class="trail-heading">'+(lang==="zh"?"你的故事":"YOUR STORY")+'</span>'+state.history.map((h,n)=>'<span class="trail-step"><b>'+(n+1)+'</b>'+esc(T(h.title))+'</span>').join("")+'</div>';
}
window.ElsewhereArt=art;
function renderStage(){
 if(!state)return;
 const m=meta(state.id),s=node(),i=state.stage,dream=isDream(),isTwist=[2,4].includes(i),sealed=isTwist&&!state.revealed[i]&&state.selected===null;
 const result=state.selected===null?null:s.choices[state.selected];
 const prior=state.history[i-1],controls=window.DreamAudio?.controls()||"";
 // Moments 3–5 open on the body written for the pick just made.
 const branch=i>=2&&prior?window.ELSEWHERE_SCENES?.[state.id]?.[state.route]?.[i-2]?.[prior.index]:null;
 const chapterBody=branch?branch:i===4&&s.routeBodies?.[state.route]?s.routeBodies[state.route]:
  i>=2&&i<=3&&prior&&s.bodyByPrior?.[prior.index]?s.bodyByPrior[prior.index]:s.body;
 const continuity=prior?(s.links?.[prior.index]||prior.result):null;
 const storyBridge=!sealed&&continuity?'<p class="story-link life-causal-bridge"><b>'+(lang==='zh'?'你刚刚选择：':'YOUR LAST CHOICE:')+' '+esc(T(prior.title))+'</b> '+esc(T(continuity))+'</p>':'';
 const sceneQuestion=esc(T(s.prompt||Q.choice));
 const clue=state.secret?'<span class="case-secret-found">'+Qe("secret")+' · '+esc(T(story(state.id).secret))+'</span>':'';
 const historyHint=''; // One causal bridge supersedes repetitive recaps
 // A final pick that falls short must not narrate the win the ending then denies.
 const short=i===4&&result?outcome(state.scores,state.history.map(c=>c.gain),state.secret):null;
 const resultText=short?.quality==="cost"?fill(T(V.finaleShort),{r:esc(T(localResource(short.kind)))}):result?esc(T(result.result)):"";
 const actions=sealed?
  '<div class="reveal-cta"><button class="big-btn" type="button" data-twist>'+Qe("reveal")+' ✧</button></div>':
  result?
   '<div class="impact"><span>'+Qe("result")+'</span><strong class="life-choice-made">'+esc(T(result.title))+'</strong><p>'+resultText+'</p>'+echoLine(i)+badge(result.gain)+'<button class="big-btn" type="button" data-continue>'+(i===4?Qe("endingNext"):Qe("next"))+' →</button></div>':
   '<div class="choices-label life-specific-question">'+sceneQuestion+'</div>'+((i===1||i===2)&&window.ELSEWHERE_ECHOES?.[state.id]?.[state.route]?'<p class="echo-ahead">'+esc(T(V.echoAhead))+'</p>':'')+lifeAhead(i)+'<div class="choices">'+state.shuffle[i].map((n,slot)=>[s.choices[n],n,slot]).map(([a,n,slot])=>'<button class="choice" type="button" data-choice="'+n+'"><span class="choice-num">0'+(slot+1)+'</span><strong>'+esc(T(a.title))+choiceHint(a,i)+'</strong><span aria-hidden="true">↗</span>'+'</button>').join("")+'</div>';
 const cover=sealed?'<button class="twist-curtain" type="button" data-twist aria-label="'+Qe("reveal")+'"><span class="curtain-eye">✧</span><small>'+Qe("twist")+'</small><strong>'+Qe("reveal")+'</strong><span aria-hidden="true">↗</span></button>':'';
 const secretButton=!sealed&&i>=2&&!(i===4&&state.selected!==null)?'<button class="secret-pin '+(state.secret?"is-found":"")+'" type="button" data-secret aria-label="'+Qe("findSecret")+'" title="'+Qe("findSecret")+'">✦</button>':'';
 const artTop='<div class="art-label"><span>'+esc(T(m.tag))+'</span><h2>'+esc(T(m.name))+'</h2></div>';
 const chapterLabels=[0,1,2,3,4].map(n=>'<span class="'+(n<i?"is-done":n===i?"is-current":"")+'"></span>').join("");
 parkSettings();
 $("#ending").replaceChildren();
 $("#game").innerHTML='<div class="game-top"><button class="ghost-btn" type="button" data-home>← '+Qe("home")+'</button><span class="game-place">'+esc(T(m.place))+'</span><div class="game-tools"><span class="count">'+(i+1)+' / 5</span>'+controls+'</div></div><div class="scene '+(isTwist?'surprise-stage':'')+(sealed?' scene-sealed':'')+'" style="--world-accent:'+m.color+'"><div class="scene-picture" data-phase="'+i+'">'+art(m.id)+(isTwist?particles():"")+secretButton+artTop+cover+'</div><div class="scene-body"><div class="progress-track"><span style="width:'+((i+1)*20)+'%"></span></div><div class="moment-pips" aria-hidden="true">'+chapterLabels+'</div>'+choiceTrail()+'<div class="case-topline"><span class="scene-kicker">'+(i+1)+' / 05 · '+esc(T(window.ELSEWHERE_VIBES?.[state.id]?.genre||m.tag))+'</span>'+counters()+'</div><p class="case-objective"><b>'+Qe("stake")+'</b> '+esc(T(story(state.id).objective))+'</p>'+(i===4?'<p class="vip-rule">'+fill(T(state.id==="amalfi"?V.ruleAmalfi:V.rule),{a:resName("proof"),b:resName("allies"),c:resName("leverage")})+' '+legendText(state.id)+' '+esc(T(V.variantRule))+'</p>':'')+'<h2>'+esc(T(sealed?Q.twist:s.title))+'</h2>'+storyBridge+'<p class="story-line">'+esc(T(sealed?(TEASE[state.id]?.[i]||Q.sealed):chapterBody))+'</p>'+clue+(i===4&&!dream&&!sealed&&state.selected===null?'<p class="case-goal">'+Qe("goal")+'</p>':"")+actions+'</div></div>';
 placeStorySettings("#game");
 // Repeating the same lifelong mission on all five scenes made even
 // lighthearted routes read like a checklist. Show it only at the opening.
 const mission=document.querySelector('#game .case-objective');
 if(mission)mission.hidden=i!==0;
 window.DreamAudio?.sync();
 if(state.selected===null&&!state.seen[i]){state.seen[i]=true;track("chapter_view",{world:state.id,chapter:i+1})}
}
function revealTwist(){
 if(!state||![2,4].includes(state.stage)||state.revealed[state.stage])return;
 state.revealed[state.stage]=true;
 renderStage();
 const el=$("#game .scene");el?.classList.add("twist-burst");
 window.DreamAudio?.fx("twist");
 window.setTimeout(()=>el?.classList.remove("twist-burst"),1450);
}
// The rules are taught by the first choice (one short toast, the page's only toast), not written before it.
function makeChoice(n){
 if(!state||state.selected!==null||(!state.revealed[state.stage]&&[2,4].includes(state.stage))||!Number.isInteger(n)||n<0||n>=3)return;
 const act=node().choices[n];
 if(!act)return;
 if(state.stage===0){state.route=n;toast(T(Q.ruleToast))}
 state.selected=n;
 state.scores[act.gain]++;
 state.history.push({stage:state.stage,index:n,title:act.title,result:act.result,gain:act.gain});
 track("choice_made",{world:state.id,chapter:state.stage+1,choice:n+1,routeVector:state.history.map(c=>c.index+1).join("-")});
 track("chapter_completed",{world:state.id,chapter:state.stage+1});
 window.DreamAudio?.fx("select");renderStage();
}
function advance(){
 if(!state||state.selected===null)return;
 if(state.stage<4){state.stage++;state.selected=null;renderStage();closeToTop()}
 else finish();
}
function strengthNote(decision){
 const title=lang==="zh"?"你的关键积累":"YOUR DECISIVE STRENGTH";
 const why=lang==="zh"?"整段人生的选择决定了这个结局。":"Your choices across this whole life decided this ending.";
 return '<p class="ending-momentum"><strong>'+title+': '+esc(T(localResource(decision.kind)))+' '+decision.momentum+'</strong> · '+why+'</p>';
}
function finish(){
 if(!state||state.history.length!==5)return;
 const m=meta(state.id),decision=resolve();
 const key=decision.kind,winning=decision.quality!=="cost";
 const copies=decision.quality==="perfect"?Qe("perfect"):decision.quality==="strong"?Qe("strong"):Qe("cost");
 const past=Array.isArray(gallery[state.id])?gallery[state.id]:[];
 const fresh=winning&&!past.includes(decision.n);
 if(fresh){gallery[state.id]=[...past,decision.n];try{localStorage.setItem(STORAGE,JSON.stringify(gallery))}catch{}}
 const variant=variantOf(key,decision.n),vFresh=winning&&remember(variants,VARIANT_STORAGE,state.id,decision.n*3+variant.index);
 // A near-miss keeps a sketch of the postcard it was reaching for.
 const sketched=!winning&&!past.includes(decision.n),sFresh=sketched&&remember(sketches,SKETCH_STORAGE,state.id,decision.n);
 // A re-render (language switch) keeps the first verdicts.
 if(!state.completed){state.freshVariant=vFresh;state.freshSketch=sFresh}
 const variantHtml=winning?'<div class="ending-variant"><b>'+esc(fill(T(V.variant),{s:T(VAR.names[variant.kind])}))+(state.freshVariant?' · '+esc(T(V.variantNew)):'')+'</b><p>'+variant.line+'</p></div>':sketched?sketchCard(state.id,decision.n,state.freshSketch)+'<p class="sketch-note">'+esc(T(state.freshSketch?V.sketchSaved:V.sketchAgain))+'</p>':'';
 // When earlier choices outweighed the final pick, the ending is framed as the life they built.
 const frame=winning&&variant.kind==="destined"?'<span class="life-frame">'+fill(T(V.inLife),{r:resName(key)})+'</span>':'';
 const resultHtml=winning?frame+esc(T(decision.entry[1])):fill(T(V.shortBy),{c:esc(T(state.history[4].title)),r:resName(key),m:decision.momentum})+(key==="proof"&&!state.secret?fill(T(V.starHelps),{r:resName(key)}):"");
 if(!state.completed){
  state.completed=true;state.freshPostcard=fresh;
  track("life_completed",{world:state.id,routeVector:state.history.map(c=>c.index+1).join("-"),outcome:decision.quality});
  track("ending_view",{world:state.id,lifeDirection:decision.n,routeVector:state.history.map(c=>c.index+1).join("-"),outcome:decision.quality});
  window.DreamAudio?.fx("ending");
 }
 const audit=state.history.filter((c,i)=>i===0||i===4); // moments 1 and 5; a near-miss finale never happened, so its recap line omits the success text
 const livedMoments=state.history.slice(1,4).filter(Boolean);
 const personalEnding='<div class="life-ending-moments"><strong>'+(lang==='zh'?'只有你的选择，才有的这些瞬间':'THE MOMENTS YOUR CHOICES CREATED')+'</strong>'+
  livedMoments.map(c=>'<p>✦ '+esc(T(c.result))+'</p>').join('')+'</div>';
 const pathTitle=story(state.id).paths[decision.route][0].title;
 const have=found(state.id),hint=nextHint(state.id,decision.route);
 const status=winning?(state.freshPostcard?V.isNew:V.isOld):V.notYet;
 // nextHint already names the Legendary ending once the nine route postcards are in.
 const hintIsLegend=[0,1,2,3,4,5,6,7,8].every(n=>have.includes(n));
 const legend=!have.includes(9)&&decision.quality!=="perfect"&&!hintIsLegend?'<p class="atlas-legend">'+legendText(state.id)+'</p>':'';
 const progress='<div class="atlas-progress'+(state.freshPostcard?' is-new':'')+'"><strong>'+esc(T(V.thisLife))+' '+have.length+' / 10 · '+esc(T(V.variants))+' '+variantsFound(state.id).length+' / 30'+sketchCount(state.id)+'</strong><span>'+esc(T(status))+'</span><p>'+(hint?esc(T(V.nextTry))+hint:esc(T(V.complete)))+'</p>'+legend+'</div>';
 parkSettings();
 $("#home").hidden=true;$("#game").hidden=true;$("#ending").hidden=false;
 $("#game").replaceChildren();
 $("#ending").innerHTML='<div class="game-top"><button class="ghost-btn" data-home>← '+Qe("home")+'</button><span>'+esc(T(m.place))+'</span><div class="game-tools"><span> '+esc(T(V.atlas))+' </span>'+(window.DreamAudio?.controls()||"")+'</div></div><div class="ending-art" style="--ending-accent:'+m.color+'">'+art(m.id)+'<span>'+(winning?Qe("collected"):Qe("notCollected"))+'</span></div><div class="ending-paper case-report"><span class="case-grade '+decision.quality+'">'+copies+'</span><span class="kicker">'+Qe("ending")+'</span><h1'+(winning?'':' class="ending-almost"')+'>'+(winning?esc(T(decision.entry[0])):fill(T(V.almost),{t:esc(T(decision.entry[0]))}))+'</h1><div class="ending-route-label">'+(lang==="zh"?"你选择的旅程 · ":"YOUR JOURNEY · ")+esc(T(pathTitle))+'</div>'+'<p>'+resultHtml+'</p>'+variantHtml+progress+(winning?strengthNote(decision):'')+personalEnding+(winning?'<div class="case-verdict">'+esc(T(decision.detail))+'</div>':'')+'<div class="case-summary"><strong>'+Qe("earned")+'</strong>'+counters()+'<div class="case-key-actions"><span>'+Qe("recap")+'</span>'+audit.map((c,i)=>'<p>• '+esc(T(c.title))+' — '+esc(T(i===1&&!winning?V.recapAlmost:c.result))+'</p>').join("")+'</div></div><div class="end-actions"><button class="big-btn" data-retry>'+Qe("replay")+' ↺</button><button class="outline-btn" data-random>'+Qe("another")+' ↗</button><button class="outline-btn" data-share>'+Qe("share")+'</button></div></div>';
 placeStorySettings("#ending");
 window.DreamAudio?.sync();closeToTop();
}
async function share(){
 if(!state||state.history.length!==5)return;
 const d=resolve(),m=meta(state.id),url=location.origin+"/elsewhere/?world="+encodeURIComponent(state.id);
 const shareTitle=d.quality==="cost"?T(Q.cost):T(d.entry[0]);
 const message=d.quality==="cost"?(lang==="zh"?"我在《平行人生》的「"+T(m.name)+"」篇还差一步就能逆转。你会怎么选？":"I came close to winning "+T(m.name)+" in Elsewhere. What would you do?"):(lang==="zh"?"我在《平行人生》的「"+T(m.name)+"」篇，经历了「"+T(d.entry[0])+"」这个结局。你的平行人生会怎样？":'I discovered "'+T(d.entry[0])+'" in Elsewhere: '+T(m.name)+'. What life will you live?');
 track("share_clicked",{world:state.id,outcome:d.quality});
 if(window.MorrowwishSocialShare?.open){window.MorrowwishSocialShare.open({title:shareTitle,message,url,language:lang,meta:{game:"elsewhere",world:state.id},onShare:platform=>track("share_clicked",{world:state.id,platform})});return}
 try{if(navigator.share){await navigator.share({title:shareTitle,text:message,url});return}}catch(err){if(err?.name==="AbortError")return}
 try{await navigator.clipboard.writeText(message+" "+url);toast(lang==="zh"?"已复制分享文案和链接":"Share link copied")}catch{toast(url)}
}
// A toast stays its reading time (SPEC-human-pace A3): max(2.5 s, 1 s + chars/6 s) zh, max(2.5 s, 1 s + words/3 s) en.
// A long unbroken string (the share URL when copying fails) counts one word per 6 characters, so it stays long enough to copy.
function toastMs(msg){const t=String(msg),zh=/[一-鿿]/.test(t),n=zh?(t.match(/[一-鿿]/g)||[]).length:Math.max(t.split(/\s+/).filter(Boolean).length,Math.ceil(t.length/6));return Math.ceil(Math.max(2500,1000+(zh?n/6:n/3)*1000))}
function toast(msg){
 $("#toast").textContent=msg;$("#toast").hidden=false;clearTimeout(toast.t);toast.t=window.setTimeout(()=>{$("#toast").hidden=true},toastMs(msg));
}
function setLanguage(l){
 if(l!=="zh"&&l!=="en")return;
 lang=l;document.documentElement.lang=l==="zh"?"zh-CN":"en";
 try{localStorage.setItem("morrowwish.language",l)}catch{}
 const url=new URLSearchParams(location.search);
 if(l==="zh")url.set("lang","zh");else url.delete("lang");
 history.replaceState(history.state||{},"",location.pathname+(url.toString()?"?"+url:"")+location.hash);
 document.querySelectorAll("[data-language]").forEach(btn=>{
  const active=btn.dataset.language===l;
  btn.classList.toggle("is-active",active);
  btn.setAttribute("aria-pressed",String(active));
 });
 $(".brand").innerHTML=(l==="zh"?"平行人生":"Elsewhere")+"<i>.</i>";
 $(".top-right span").textContent=l==="zh"?"MORROW WISH · 平行人生":"A MORROW WISH ADVENTURE";
 $(".footer-title").textContent=l==="zh"?"平行人生 · MORROW WISH":"ELSEWHERE · MORROW WISH";
 const credit=$(".music-credit");if(credit)credit.innerHTML='<span class="music-credit-title">'+esc(T(V.credits))+'</span>'+creditsHtml();
 if(!state)renderHome();else if(state.life)window.ElsewhereLife?.render();else if($("#ending").hidden)renderStage();else finish();
 window.DreamAudio?.sync();
}
document.addEventListener("click",e=>{
 const el=e.target.closest("button,a");if(!el)return;
 if(el.matches("[data-twist]"))revealTwist();
 else if(el.matches("[data-language]"))setLanguage(el.dataset.language);
 else if(el.matches("[data-world]"))openWorld(el.dataset.world);
 else if(el.matches("[data-random]"))randomWorld();
 else if(el.matches("[data-home]"))renderHome();
 else if(el.matches("[data-retry]"))openWorld(state.id,true);
 else if(el.matches("[data-choice]"))makeChoice(Number(el.dataset.choice));
 else if(el.matches("[data-continue]"))advance();
 else if(el.matches("[data-secret]")&&state&&!state.secret&&!(state.stage===4&&state.selected!==null)){
  state.secret=true;state.scores.proof++;
  window.DreamAudio?.fx("secret");toast(T(story(state.id).secret));renderStage();
 }
 else if(el.matches("[data-share]"))share();
});
window.addEventListener("popstate",()=>{const id=new URLSearchParams(location.search).get("world");if(!id)renderHome();else if(!state||state.id!==id)openWorld(id,false,false)});
const urlWorld=new URLSearchParams(location.search).get("world");
setLanguage(lang);
if(urlWorld&&CASES[urlWorld])openWorld(urlWorld,false,false);
if("serviceWorker" in navigator)(()=>Promise.resolve())("/elsewhere/sw.js").catch(()=>{});
})();