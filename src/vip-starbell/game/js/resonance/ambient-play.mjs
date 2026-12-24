const locale=()=>window.MorrowwishI18n?.get?.()==="zh"?"zh":"en";
const t=(zh,en)=>locale()==="zh"?zh:en;
export const activities={
 "muling:tea":{title:["花园罐罐时间","Garden snack time"],action:["一起吃罐罐","Share canned fish"],hint:["暮铃拿来两罐罐头，给你留了最喜欢的口味。","Luna brought two cans and saved you your favourite flavour."]},
 "muling:map":{title:["暮铃的地图","Luna’s map"],action:["帮暮铃转正地图","Turn the map around"],hint:["暮铃：奇怪，海怎么跑到山上去了？你来看看这张地图。","Luna: Strange. How did the sea end up on the mountain? Take a look at this map."]},
 "muling:bells":{title:["修理旧铃","The old bell"],action:["帮暮铃修理","Help Luna repair it"],hint:["暮铃打开工具袋，请你帮忙扶稳旧铃。","Luna opens the toolbox and asks you to steady the old bell."]},
 "muling:cooking":{"title":["烟熏惊喜","A smoky surprise"],"action":["一起尝尝今天的料理","Taste today's cooking together"],"hint":["暮铃端来一盘微微焦黑的点心，偷偷看你的表情。","Luna brings over a slightly scorched snack and watches your expression."]},
 "muling:accountability":{"title":["一起决定","Decide together"],"action":["先听听大家的想法","Ask everyone what they think"],"hint":["暮铃带来了修花园铃铛的提议。这一次，她没有擅自开始。","Luna brings a proposal to repair the garden bell. This time, she hasn't started without asking."]},
 "jiedeng:maintain-lighthouse":{"title":["家铃的声音","Keeping the house bells ringing"],"action":["陪檐灯检查家铃","Check the house bells with Alder"],"hint":["檐灯正记下每家不同的门铃声，怕哪一家又找不着回家的路。","Alder is recording each home's distinctive chime, so no one loses their way home again."]},
 "qilan:chart-harbor":{"title":["下一段旅程","The next journey"],"action":["和栖蓝看看新巡铃图","Look over the new chart"],"hint":["栖蓝摊开巡铃图，上面画着几条新的路线。","Skye unfolds a chart with several new routes drawn on it."]},
 "yahe:plant-herbs":{"title":["药草园的新芽","New garden shoots"],"action":["看看水渠和新芽","Look at the channels and shoots"],"hint":["芽禾蹲在新苗旁，正犹豫要把下一批种子种在哪里。","Fern sits beside the seedlings, wondering where to plant the next seeds."]},
 "yuchuan:inspect-water":{"title":["水边的记录","Notes by the water"],"action":["陪榆川核对水量","Review the water readings"],"hint":["榆川把两份水量记录放在一起，等你来看看。","Rowan lays two water-level records side by side for you to see."]},
 "jinpo:test-safety":{"title":["一起设计新花灯","Designing a new lantern together"],"action":["听听烬婆和小栗的意见","Listen to Ember and Pip"],"hint":["烬婆把新灯架的图样铺在桌上，留了块空白让小栗画自己的主意。","Ember spreads a lantern-frame design on the table, leaving a space for Pip's own ideas."]},
 "xiaomao:assemble-part":{"title":["小栗的新灯架","Pip's new lantern frame"],"action":["看看小栗的成果","Look at Pip's work"],"hint":["小栗举起刚做好的灯架，兴奋地让你看看歪耳猫的影子。","Pip proudly lifts a new lantern frame to show you the crooked-eared cat's shadow."]},
 "lingyu:prepare-flight":{"title":["出发前的风","Wind before departure"],"action":["陪翎羽观察风向","Watch the wind with Wren"],"hint":["翎羽把风标递给了远帆：「以后你挑风，我跟着。」","Wren hands the wind marker to Finn: \"From now on you pick the wind. I'll follow.\""]},
 "yuanfan:deliver-cargo":{"title":["自己的路线","A route of my own"],"action":["听远帆讲讲新路线","Hear Finn's route"],"hint":["远帆指着自己画出的航线，眼里闪着期待。","Finn points to a route drawn in their own hand, eyes bright with anticipation."]},
 "moye:catalog-record":{"title":["档案的新规则","New archive rules"],"action":["看看档案的查阅说明","Read the archive guide"],"hint":["墨页正在整理新目录，把公共记录与私人记录分开。","Quill is sorting the new catalogue, separating public from personal records."]},
 "baikan:verify-document":{"title":["再核对一次","Check once more"],"action":["陪白笺比对原件","Compare the originals"],"hint":["白笺发现了另一份记录，想先把两份放在一起看看。","Ivy has found another record and wants to compare the originals first."]},
 "xingya:align-observatory":{"title":["各地的星图","Each settlement's stars"],"action":["看看各地送来的观测记录","Review the settlements' readings"],"hint":["星芽桌上不再只有一张中央星图，而是六地送来的记录。","Nova's desk now holds readings from the six regions, rather than just one central star chart."]},
 "lichuan:guide-caravan":{"title":["有回信的旅程","A journey with replies"],"action":["听砾川说下一趟旅行","Hear about Flint's next journey"],"hint":["砾川整理着行囊，旁边放着写给风铃镇朋友的信。","Flint packs a bag beside a letter addressed to a friend in Windchime Town."]}
};
function install(){
 const stage=document.getElementById("stage"),api=window.CatBondResonance;if(!stage||!api)return;
 const atRegion=region=>region==="garden"?window.__game?.scene==="yard":window.__game?.scene==="map"&&window.WorldMap?.currentRegion===region;
 let overlay=null,active=null;const el=(tag,cls,copy)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(copy)n.textContent=copy;return n;};
 function close(){overlay?.remove();overlay=null;active=null;}
 /* director live 04:29Z #5: after 稍后再聊 a side talk no longer pops on the next tap (taps for a nearby glint landed on the NPC); a toast says
    how to reopen it, and a second tap on the same NPC within 5 s opens it */
 const later=new WeakMap(),armed=new Map();const later_=()=>{const S=window.State?.S;if(!S)return new Set();let m=later.get(S);if(!m)later.set(S,m=new Set());return m;};
 function dismiss(){if(active){const ids=active.event?[active.event.id]:active.options.map(o=>o.id);ids.forEach(id=>later_().add(id));}close();}
 function render(){
  if(!active||!overlay)return;overlay.replaceChildren();
  if(!active.event){
   const panel=el("section","res-ambient-card");panel.append(el("h2","",t("想一起做什么？","What shall we do together?")));
   for(const event of active.options){const choice=el("button","res-ambient-action",t(...activities[event.id].title));choice.type="button";choice.dataset.ambientChoice=event.id;choice.onclick=()=>{if(active.slot!==window.State.S||!api.isCurrentAction(active.token)||!atRegion(event.region)){close();return;}active.event=event;render();};panel.append(choice);}
   const later=el("button","res-ambient-action res-ambient-dismiss",t("稍后再聊","Maybe later"));later.type="button";later.onclick=dismiss;panel.append(later);overlay.append(panel);return;
  }
  const {event,done}=active,a=activities[event.id];
  const panel=el("section","res-ambient-card");const title=el("h2","",t(...a.title)),hint=el("p","",done?event.text[locale()]:t(...a.hint));panel.append(title,hint);

  if(done)panel.append(el("small","",t("信任 +2","Trust +2")));
  const button=el("button","res-ambient-action",done?t("返回探索","Return to exploration"):t(...a.action));button.type="button";
  button.onclick=()=>{if(done){close();return;}if(active.slot!==window.State.S||!api.isCurrentAction(active.token)||!atRegion(event.region)){close();return;}const r=api.ambient({id:event.id,operation:event.operation,region:event.region,verified:true,token:active.token});if(r.ok){active.done=true;render();}else hint.textContent=t("未能保存，请重试。","Unable to save. Try again.");};
  panel.append(button);if(!done){const later=el("button","res-ambient-action res-ambient-dismiss",t("稍后再聊","Maybe later"));later.type="button";later.onclick=dismiss;panel.append(later);}overlay.append(panel);
 }
 window.addEventListener("cat-bond-resonance-npc-profile",e=>{const profile=e.detail;if(overlay||!profile?.id)return;const options=(profile.ambient||[]).filter(a=>a.npc===profile.id&&activities[a.id]&&atRegion(a.region)&&api.ambientAvailable(a.region).some(e=>e.id===a.id));if(!options.length)return;if(options.every(o=>later_().has(o.id))){const now=Date.now();if(now-(armed.get(profile.id)||0)>5000){armed.set(profile.id,now);window.__game?.toast?.({zh:"想"+activities[options[0].id].action[0]+"，就再点一次。",en:"Tap again to: "+activities[options[0].id].action[1]});return;}armed.delete(profile.id);}active={options,event:options.length===1?options[0]:null,slot:window.State.S,token:api.captureAction(),done:false};overlay=el("div","cb-story-overlay is-visible res-ambient-simple");overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");stage.append(overlay);render();});
 window.addEventListener("morrowwish-language-change",render);window.addEventListener("cat-bond-active-save-changed",close);
}
if(typeof document!=="undefined"){if(document.readyState==="complete")install();else document.addEventListener("DOMContentLoaded",install,{once:true});}
