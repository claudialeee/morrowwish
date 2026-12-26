// Post-ending conversations use the canonical slot and choice outcomes. No second quest state.
import {sideMemory} from "./side-adventures.mjs";
import {campaign} from "./campaign.mjs?v=vip-letters-1";
import {gardenTrustDialogue,gardenSmallTalk,gardenTrustReady} from "./garden-trust.mjs?v=vip-story-45";
const lines={
 jiedeng:{normal:["今晚小猫们帮我挂好了风铃。我带了集市上的糖果。","The kittens helped hang the chimes tonight. I brought sweets from the market."],method:"precise-beacon",alternate:["那天古铃响起后，大家又听得出自家门前的铃了。","Ever since the town bell rang again, everyone can recognize the chime at their own door."]},
 qilan:{normal:["新地图放在这里啦！下回想去风铃镇，咱们一起抄近路。","I left the new map here! Next time we visit Windchime Town, let's take the shortcut."],method:"rapid-rescue",alternate:["我们一起画的第一条路，我还留着呢。下次我来带路！","I still have the first trail we drew together. Next time I'll lead!"]},
 yahe:{normal:["月叶长出新芽了！等它再大一点，就能搭出一座小桥。","The moonleaf has sprouted! When it grows a little more, we can make a tiny bridge."],method:"herbal-supplies",alternate:["水道通啦，药草也长高了。下回送你一盆猫薄荷！","The water's flowing and the herbs are growing. I'll bring you a pot of catnip next time!"]},
 yuchuan:{normal:["地下的发光菌又长出来了。下回带你去看看！","The glowing fungi are back underground. I'll take you to see them next time!"],method:"root-stability",alternate:["多亏你稳住了根系！新水量表挂好了，欢迎随时来看看。","Thanks for stabilizing the roots! The new water chart is up. Come check it anytime."]},
 jinpo:{normal:["小栗把我的老灯做成了歪耳猫。小家伙，还真挺好看。","Pip turned my old lantern into a crooked-eared cat. It's rather charming, actually."],method:"shared-repair",alternate:["工坊出了岔子，得我这个老婆子亲自去说。下回可不能光顾着摆弄图纸喽。","When something goes wrong in the workshop, it's my job to tell the others. Can't spend all day hiding behind my blueprints."]},
 xiaomao:{normal:["我想在花园办场影子戏！师傅答应来帮我挂灯。","I want to put on a shadow show in the garden! Master promised to help hang the lanterns."],method:"worker-transparency",alternate:["每回试灯，师傅都让我把结果贴墙上。我画了个歪耳猫，表示这盏灯没问题！","Ember has me post our lamp tests on the wall. I draw a crooked-ear cat when a lamp passes!"]},
 lingyu:{normal:["远帆今天独自飞过了群岛！我在码头给他准备了罐罐。","Finn flew across the islands on his own today! I've saved a can of fish for him at the dock."],method:"escort-flight",alternate:["那次一起训练真有意思！现在我们有各自的航线，也常常约好一起飞。","That training was wonderful! We have our own routes now, and often arrange to fly together."]},
 yuanfan:{normal:["今天的信送到了。我还给花园带了一根从云脊吹来的羽毛。","Today's letters are delivered. I brought the garden a feather carried by the Skyspine winds."],method:"fast-courier",alternate:["你那时让我自己领航。现在我每周都飞一趟花园的航线。","You let me take the lead back then. Now I fly the garden route every week."]},
 moye:{normal:["又有小猫来翻旧画了。私人的那几本我收在柜子里，得先问问主人。","More kittens came to look at the old pictures. I keep private books in the cabinet. Best ask their owners first."],method:"verified-records",alternate:["有位阿婆认出了画里的小猫，还帮我补上了一个名字。多亏她来看看。","A grandmother recognized a kitten in one of the pictures and helped me fill in a missing name. I'm glad she came."]},
 baikan:{normal:["六地的新故事越写越多啦！我得给书架再加一层。","New stories are arriving from all six regions! I'll need another shelf."],method:"full-records",alternate:["我在旧图上贴了小书签，改过哪里一眼就能看出来。可别把书签当玩具抓走呀。","I put little tabs on the old maps so you can spot any changes. No pouncing on the tabs, please!"]},
 xingya:{normal:["六地每月轮流给古铃调音，新星图漂亮极了！下次带你去看星星。","The six lands take turns tuning their old bells each month, and the new star chart looks fantastic! Let's go stargazing sometime."],method:"coordinated-repair",alternate:["以前观星台只有我一个守着。现在别处也帮着看星星，我终于能睡个懒觉啦。","I used to watch the stars all by myself. Now the other regions help. I can finally sleep in!"]},
 lichuan:{normal:["星桥上又能听见风铃镇的铃了。下次走夜路，就让它给我们伴奏吧。","You can hear Windchime Town from the star bridge again. Next time we travel at night, the chimes can keep us company."],method:"distributed-repair",alternate:["那次大家一起决定怎样维修，我才重新敢走那条旧路。现在每支商队都可以自己选择。","When everyone decided how to repair the route together, I found the courage to travel it again. Every caravan can now choose its own way."]},
 muling:{normal:["钥匙在这儿，罐罐也准备好了。今天要不要在花园晒晒太阳？我给你留了最喜欢的口味。","I've got my key, and the canned fish is ready. Fancy a nap in the sun? I saved your favorite flavor."]}
};
const muling={
 anger:["今天去风铃镇修门铃。……想来就来，带点心。","Off to mend doorbells in Windchime today. …Come if you want. Bring snacks."],
 distance:["我去收拾工具。你随便逛，想说话了就摇一下铃。","I'll go sort the tools. Wander wherever you like. Ring once when you want to talk."],
 understand:["还有点活没干完。……干完了，一起去看新开的花？","Still a bit of work left. …After that, want to go see the new flowers?"]
};

// The player learns their name in library:M-03.
const playerTitle=(zh,view)=>view?.completed?.includes("library:M-03")?(zh?"小曦":"Sunny"):(zh?"你":"You");
export function skyChapterVisitors(view){return view&&!view.ending&&view.completed?.includes("sky:S-05")?["lingyu","yuanfan"]:[];}
 const skyVisit={
  lingyu:{normal:["今天我让远帆独自送信，我留在码头等他回来。我在观风台记下的风向，花园的猫咪也用得上。","Today Finn delivers letters on his own. I wait at the dock for him. The wind notes I keep at the lookout help the garden cats too."],alternate:["一起训练时，他告诉我什么时候需要帮助。现在我学会了先问，再伸手。","During our training he told me when he needed help. Now I ask before lending a paw."]},
  yuanfan:{normal:["我画了张新的风路图！下次去远风岛看看，听说老信使在那儿藏了补给。","I drew a new wind-route chart! Let's visit Farwind Isle sometime. They say the old couriers hid supplies there."],alternate:["谢谢你让我领飞。今天的信，我是自己送过来的。姐姐在码头等我。","Thank you for letting me lead. I delivered today's letters myself. My sister is waiting at the dock."]}
 };
export function homeConversation(id,view,profile,snapshot){
 const q=lines[id];if(skyChapterVisitors(view).includes(id)){const visit=skyVisit[id];return profile?.methods?.includes(q.method)?visit.alternate:visit.normal;}if(!q||!view?.ending||(id!=="muling"&&!view.returned?.includes(id)))return null;
 if(id==="muling"){
  const c=snapshot?.choices||{},base=muling[c["library:M-04"]]||q.normal;
  const responses={
   "sky:S-04":{joke:["那天你还想把两罐都吃掉呢。","That day you wanted to eat both cans, remember?"],company:["谢谢你那天安静地陪我坐着。","Thank you for sitting quietly beside me that day."],search:["那天在云海，你说要帮我找那位朋友。你找到了。","That day above the clouds, you said you'd help me find that friend. You did."]},
   "library:M-03":{details:["你问的，我都照实说。","Whatever you ask, I'll tell you straight."],hurt:["那天你问我为什么装作不认识你。以后不装了。","That day you asked why I pretended not to know you. No more pretending."],space:["我会给你需要的时间。","I'll give you the time you need."]},
   "finale:B-01":{stop:["那天你叫我停下，我才听见你在说什么。","That day you told me to stop. Only then did I hear what you were saying."],challenge:["那天你说「这次我自己选」。我记住了。","That day you said, 'This time, I choose.' I haven't forgotten."]},
   "epilogue:E-02":{listen:["阿婆说门铃还有点歪，我明天再去看看。","Gran says her doorbell's a bit crooked. I'll check it tomorrow."],help:["谢谢你那天给我递工具。","Thanks for passing me the tools that day."],space:["等阿婆愿意见我了，我再过去。","I'll visit Gran when she's ready to see me."]}
  };
  // One memory per day, so Luna does not recite every choice at once.
  const said=Object.entries(responses).map(([scene,variants])=>variants[c[scene]]).filter(Boolean),pick=said.length?said[Math.floor(Date.now()/864e5)%said.length]:null;
  return [0,1].map(i=>[base[i],pick?.[i]].filter(Boolean).join(i?" ":""));
 }
 return q.alternate&&profile?.methods?.includes(q.method)?q.alternate:q.normal;
}
const playerReplies={
 jiedeng:["谢谢！下次我也带些点心来看大家。","Thank you! I'll bring some treats next time I visit."],
 qilan:["好呀，下次就跟着你的地图走。","Sounds good! I'll follow your map next time."],
 yahe:["真期待！我也会帮忙照顾新芽。","I can't wait! I'll help look after the sprouts."],
 yuchuan:["好呀，下次带我去看看吧。","I'd love to see them next time."],
 jinpo:["小栗有你这样的师傅真好。","Pip is lucky to have you as a mentor."],
 xiaomao:["太好了，我等着看你的新作品！","Wonderful! I can't wait to see what you make next."],
 lingyu:["看到你们都找到自己的方向，我真开心。","I'm glad you've both found your own way."],
 yuanfan:["真好！下次有机会我们一起飞。","That's wonderful! Let's fly together sometime."],
 moye:["这些故事能被好好保存，真好。","I'm glad these stories are being looked after."],
 baikan:["辛苦啦！下次我也来看看新记录。","Thanks for all your work! I'll come see the new records."],
 xingya:["好呀！也别忘了好好休息。","I'd love to! Don't forget to get some rest, too."],
 lichuan:["好呀，下次我们再一起走那条路。","I'd love to travel that road together again."],
 muling:["好呀。能和你一起过这样的日子，我很开心。","I'd like that. I'm happy we can share days like these."]
};
const visits={
 qilan:{action:["一起标出回家的航线","Mark the route home together"],done:["你们在新航图上标出花园。以后每次迷路，都能顺着这条线回家。纪念物：栖蓝的新航图。","Together you mark the garden on the new chart. Whenever you lose your way, this route will lead home. Keepsake: Skye’s new route chart."]},
 yahe:{action:["一起给月叶浇水","Water the moonleaf together"],done:["新芽在水珠下舒展开来。芽禾把第一片新叶留给花园。纪念物：月叶新芽。","A new shoot unfurls beneath the droplets. Fern leaves the first new leaf in the garden. Keepsake: Moonleaf sprout."]},
 xiaomao:{action:["点亮歪耳猫灯","Light the crooked-ear lantern"],done:["歪耳猫的影子跳上墙，小栗笑着把灯挂好。纪念物：歪耳灯。","The crooked-eared cat’s shadow jumps onto the wall. Pip hangs the lantern with a grin. Keepsake: Crooked-ear lantern."]}
};
export function mountHomeConversation(id,api,{trustVisit=false}={}){
 const view=api.view(),actor=campaign.cast[id],baseCopy=homeConversation(id,view,api.supportProfile(actor?.region),api.snapshot())||(trustVisit?gardenSmallTalk[id]:null),memories=sideMemory(id,window.State.S),copy=baseCopy&&[0,1].map(i=>[baseCopy[i],...memories.map(m=>m[i])].join(i?" ":""));
 const stage=document.getElementById("stage");if(!stage||!copy||window.__game?.scene!=="yard")return false;
 const owner=window.State.S;api.close?.();document.querySelector(".res-home-conversation")?.dispatchEvent(new Event("cat-bond-close"));
 const root=document.createElement("div");root.className="cb-story-overlay is-visible res-host res-home-conversation";
 const panel=document.createElement("section");panel.className="res-dialogue";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");
 const art=document.createElement("img");art.className="res-portrait";art.alt="";art.src=new URL(id==="muling"?"../../assets/core-art-remaster/leads/muling.webp":"../../assets/npc/"+id+"-painted.webp",import.meta.url).href;
 const body=document.createElement("div");body.className="res-body";const title=document.createElement("h2"),line=document.createElement("p"),controls=document.createElement("div"),close=document.createElement("button");
 title.className="res-speaker";line.className="res-line";controls.className="res-controls";close.type="button";close.className="res-visible-next";
 const visit=view.ending&&view.returned?.includes(id)?visits[id]:null,action=document.createElement("button");action.type="button";action.dataset.homeRevisit=id;let replying=false;const reply=(view.ending||trustVisit)?(baseCopy===gardenSmallTalk.baikan?["想看你新写的故事！","I'd love to read your new story!"]:playerReplies[id]):null;let finished=!!window.GardenExploration?.read(owner).keepsakes.includes("revisit-"+id);if(visit)controls.append(action);controls.append(close);body.append(title,line,controls);panel.append(art,body);root.append(panel);
 function render(){if(owner!==window.State.S||window.__game?.scene!=="yard"){dispose();return}const zh=window.MorrowwishI18n?.get?.()==="zh";panel.dataset.speaker=replying?"player":id;const url=new URL(replying?"../../assets/core-art-remaster/leads/player.webp":id==="muling"?"../../assets/core-art-remaster/leads/muling.webp":"../../assets/npc/"+id+"-painted.webp",import.meta.url).href;if(art.src!==url)art.src=url;title.textContent=replying?playerTitle(zh,api.view?.()):actor.name[zh?"zh":"en"];line.textContent=replying?reply[zh?0:1]:visit&&finished?[visit.done[zh?0:1],...memories.map(m=>m[zh?0:1])].join(zh?"":" "):copy[zh?0:1];if(visit){action.hidden=finished||!!reply&&!replying;action.textContent=visit.action[zh?0:1];}close.textContent=reply&&!replying?(zh?"继续":"Continue"):(zh?"关闭":"Close");panel.setAttribute("aria-label",title.textContent);}
 function dispose(){root.remove();window.removeEventListener("morrowwish-language-change",render);window.removeEventListener("cat-bond-active-save-changed",dispose);window.removeEventListener("pagehide",dispose);}
 action.onclick=()=>{if(owner!==window.State.S||window.__game?.scene!=="yard"||!visit||finished)return;if(window.GardenExploration?.completeRevisit(id)){finished=true;replying=false;window.MorrowwishAudio?.effect?.("discover");window.__game?.toast?.({zh:visit.done[0],en:visit.done[1]});render();close.focus();}};close.onclick=()=>{if(reply&&!replying){replying=true;render();return;}dispose();};root.addEventListener("click",e=>{if(!e.target.closest?.("button,a,input,select")&&panel.contains(e.target))close.click();});root.addEventListener("cat-bond-close",dispose);root.addEventListener("keydown",e=>{if(e.key==="Escape")dispose();});
 if(owner!==window.State.S)return false;stage.append(root);window.addEventListener("morrowwish-language-change",render);window.addEventListener("cat-bond-active-save-changed",dispose);window.addEventListener("pagehide",dispose,{once:true});render();close.focus();return true;
}

 // A private conversation uses the existing dialogue skin and portrait only.
 // Complete the final page to persist it; closing midway never consumes it.
 export function mountTrustConversation(id,api){
  const view=api.view(),actor=campaign.cast[id],lines=gardenTrustDialogue(id),owner=window.State.S,stage=document.getElementById("stage");
  if(!stage||!actor||!lines.length||window.__game?.scene!=="yard"||!gardenTrustReady(campaign,view,id)||view.gardenSecrets?.includes(id))return false;
  const token=api.captureAction();api.close?.();document.querySelector(".res-home-conversation")?.dispatchEvent(new Event("cat-bond-close"));
  const root=document.createElement("div");root.className="cb-story-overlay is-visible res-host res-home-conversation";root.dataset.gardenSecret=id;
  const panel=document.createElement("section");panel.className="res-dialogue";panel.dataset.speaker=id;panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");
  const art=document.createElement("img");art.className="res-portrait";art.alt="";art.src=new URL(id==="muling"?"../../assets/core-art-remaster/leads/muling.webp":"../../assets/npc/"+id+"-painted.webp",import.meta.url).href;
  const body=document.createElement("div"),title=document.createElement("h2"),line=document.createElement("p"),controls=document.createElement("div"),next=document.createElement("button"),close=document.createElement("button");
  body.className="res-body";title.className="res-speaker";line.className="res-line";line.setAttribute("aria-live","polite");controls.className="res-controls";next.type=close.type="button";next.className="res-visible-next";controls.append(next,close);body.append(title,line,controls);panel.append(art,body);root.append(panel);
  let cursor=0,disposed=false,failed=false;
  const current=()=>!disposed&&owner===window.State.S&&window.__game?.scene==="yard"&&api.isCurrentAction(token);
  function dispose(){disposed=true;root.remove();window.removeEventListener("morrowwish-language-change",render);window.removeEventListener("cat-bond-active-save-changed",dispose);window.removeEventListener("pagehide",dispose);}
  function render(){if(!current()){dispose();return}const zh=window.MorrowwishI18n?.get?.()==="zh",i=zh?0:1;const turn=lines[cursor],player=turn.speaker==="player";panel.dataset.speaker=turn.speaker;const url=new URL(player?"../../assets/core-art-remaster/leads/player.webp":id==="muling"?"../../assets/core-art-remaster/leads/muling.webp":"../../assets/npc/"+id+"-painted.webp",import.meta.url).href;if(art.src!==url)art.src=url;title.textContent=player?playerTitle(zh,api.view?.()):actor.name[zh?"zh":"en"];line.textContent=turn.text[i]+(failed?(zh?"（保存失败，请重试。）":" (Save failed. Please try again.)"):"");next.textContent=cursor===lines.length-1?(zh?"结束对话":"Finish conversation"):(zh?"继续":"Continue");close.textContent=zh?"关闭":"Close";panel.setAttribute("aria-label",title.textContent);}
  next.onclick=()=>{if(!current()){dispose();return}if(cursor<lines.length-1){cursor++;render();return}const result=api.completeGardenTrust(id,token);if(result?.ok)dispose();else{failed=true;render();}};
  close.onclick=dispose;root.addEventListener("click",e=>{if(!e.target.closest?.("button,a,input,select")&&panel.contains(e.target))next.click();});root.addEventListener("cat-bond-close",dispose);root.addEventListener("keydown",e=>{if(e.key==="Escape")dispose()});
  stage.append(root);window.addEventListener("morrowwish-language-change",render);window.addEventListener("cat-bond-active-save-changed",dispose);window.addEventListener("pagehide",dispose,{once:true});render();next.focus();return true;
 }
