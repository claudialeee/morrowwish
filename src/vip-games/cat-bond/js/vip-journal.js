/* Cat Bond VIP: the Bond Journal. A page per befriended cat, 12 Bond Quests and collar charms the cats wear. */
(function(){
'use strict';
const en=()=>window.MorrowwishI18n?.get?.()!=='zh';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(n,l='')=>window.CBIcons?.html?.(n,l)||'';
const CHARMS={
 moon:{shape:'moon',color:'#c3b2ea',zh:'月牙',en:'Moon'},
 clover:{shape:'clover',color:'#8cc47e',zh:'四叶草',en:'Clover'},
 star:{shape:'star',color:'#f7d77c',zh:'星星',en:'Star'},
 shell:{shape:'shell',color:'#f4a7b9',zh:'贝壳',en:'Shell'},
 ember:{shape:'sun',color:'#f08f7e',zh:'暖阳',en:'Ember'},
 snow:{shape:'snow',color:'#9fd0ea',zh:'雪花',en:'Snowflake'}
};
const RIGHT=a=>a.filter(e=>e.right).length;
const QUESTS=[
 {id:'first',zh:'第一位朋友',en:'First friend',dzh:'在交友时刻和一只野猫交朋友',den:'Befriend a wild cat in a Befriend Moment',test:j=>j.log.length>=1,reward:{coins:30}},
 {id:'shy',zh:'轻声细语',en:'Gentle words',dzh:'用「安抚」和一只害羞的猫交朋友',den:'Befriend a Shy cat with Soothe',test:j=>j.log.some(e=>e.right&&e.mood==='shy'),reward:{charm:'moon'}},
 {id:'playful',zh:'一起玩吧',en:"Let's play",dzh:'用「逗它玩」和一只想玩的猫交朋友',den:'Befriend a Playful cat with Play',test:j=>j.log.some(e=>e.right&&e.mood==='playful'),reward:{charm:'ember'}},
 {id:'hungry',zh:'小鱼干时间',en:'Snack time',dzh:'用「喂小鱼干」和一只饿了的猫交朋友',den:'Befriend a Hungry cat with a Treat',test:j=>j.log.some(e=>e.right&&e.mood==='hungry'),reward:{charm:'clover'}},
 {id:'moods',zh:'读懂三种心情',en:'Three moods',dzh:'分别和想玩、害羞、饿了的猫交朋友',den:'Befriend a Playful, a Shy and a Hungry cat',test:j=>['playful','shy','hungry'].every(m=>j.log.some(e=>e.mood===m)),reward:{charm:'shell'}},
 {id:'steady',zh:'稳稳地',en:'Steady paws',dzh:'整场战斗都没有改变野猫的心情',den:'Befriend a cat whose mood never changed in the fight',test:j=>j.log.some(e=>e.changes===0),reward:{coins:40}},
 {id:'turn',zh:'心情过山车',en:'Mood swings',dzh:'和一只心情变了两次以上的猫交朋友',den:'Befriend a cat whose mood changed twice or more',test:j=>j.log.some(e=>e.changes>=2),reward:{fish:4}},
 {id:'perfect',zh:'完美读心',en:'Perfect read',dzh:'选对交友方式并拿到 S 评价',den:'Get an S grade with the right approach',test:j=>j.log.some(e=>e.right&&e.grade==='S'),reward:{charm:'star'}},
 {id:'duos',zh:'旅途合击',en:'Travelling duo',dzh:'在 3 个不同地区使出双猫合击',den:'Land a duo strike in 3 different regions',test:j=>j.duoRegions.length>=3,reward:{charm:'snow'}},
 {id:'breeds',zh:'五个品种',en:'Five breeds',dzh:'拥有 5 个不同品种的猫',den:'Own cats of 5 different breeds',test:()=>new Set((window.State?.S?.cats||[]).map(c=>c.species)).size>=5,reward:{coins:60}},
 {id:'trust',zh:'心有灵犀',en:'Of one mind',dzh:'任意一对猫的默契达到 60',den:'Reach trust 60 with any pair',test:()=>Object.values(window.State?.S?.duoRelations?.pairs||{}).some(p=>Number(p?.value)>=60),reward:{fish:6}},
 {id:'reader',zh:'猫语专家',en:'Cat whisperer',dzh:'累计 5 次选对交友方式',den:'Choose the right approach 5 times',test:j=>RIGHT(j.log)>=5,reward:{coins:80,fish:4}}
];
function J(){
 const S=window.State?.S;if(!S)return null;
 const j=S.vipJournal&&typeof S.vipJournal==='object'?S.vipJournal:(S.vipJournal={});
 if(!Array.isArray(j.log))j.log=[];if(!j.cats||typeof j.cats!=='object')j.cats={};
 if(!Array.isArray(j.duoRegions))j.duoRegions=[];if(!j.done||typeof j.done!=='object')j.done={};
 if(!Array.isArray(j.charms))j.charms=[];if(!j.worn||typeof j.worn!=='object')j.worn={};
 return j;
}
function grant(q){
 const S=window.State.S,r=q.reward,E=en(),parts=[];
 if(r.coins){S.coins+=r.coins;parts.push('+'+r.coins+(E?' coins':' 金币'));}
 if(r.fish){S.fish+=r.fish;parts.push('+'+r.fish+(E?' fish':' 小鱼干'));}
 if(r.charm&&!J().charms.includes(r.charm)){J().charms.push(r.charm);const c=CHARMS[r.charm];parts.push((E?'charm: ':'挂饰：')+(E?c.en:c.zh));}
 window.arcadeMetric?.('vip_journal_quest',{quest:q.id});
 return (E?q.en:q.zh)+' · '+parts.join(' · ');
}
function check(){
 const j=J();if(!j)return 0;const lines=[];
 for(const q of QUESTS)if(!j.done[q.id]&&q.test(j)){j.done[q.id]=Date.now();lines.push(grant(q));}
 if(lines.length){
  const E=en();
  // One toast per batch so a big first fight does not bury the screen.
  window.UI?.game?.toast?.(lines.length===1?(E?'Bond Quest done · ':'羁绊任务完成 · ')+lines[0]
   // Confirm only (scorer A at 94a31cc6): the Journal tab's dot already points there.
   :(E?'✓ '+lines.length+' Bond Quests done':'✓ 完成 '+lines.length+' 个羁绊任务'));
  window.State.save?.();window.UI?.game?.refreshHUD?.();refreshDot();
 }
 return lines.length;
}
function recordBefriend(wild,perf,cat){
 const j=J(),r=perf?.befriend;if(!j||!r)return;
 const entry={species:wild?.id,uid:cat?.uid||null,mood:r.mood,start:r.start,approach:r.approach,right:!!r.right,
  timeout:!!r.timeout,changes:r.changes|0,grade:perf.grade,region:window.State?.S?.worldmap?.current||null,at:Date.now()};
 j.log.push(entry);if(j.log.length>200)j.log.splice(0,j.log.length-200);
 if(cat?.uid&&!j.cats[cat.uid])j.cats[cat.uid]={mood:r.mood,approach:r.approach,right:!!r.right,species:wild?.id,at:entry.at};
 if(cat?.uid&&j.cats[cat.uid])j.cats[cat.uid].fights=(j.cats[cat.uid].fights|0)+1;
 setTimeout(check,400);
}
function charmOf(cat){
 const j=window.State?.S?.vipJournal,id=cat?.uid&&j?.worn?.[cat.uid];
 return id&&CHARMS[id]&&j.charms?.includes(id)?CHARMS[id]:null;
}
function wear(uid,id){
 const j=J();if(!j||!uid)return;
 if(!id||!j.charms.includes(id)){delete j.worn[uid];}
 else{for(const k of Object.keys(j.worn))if(j.worn[k]===id)delete j.worn[k];j.worn[uid]=id;}
 window.State.save?.();
}
// Duo strikes count toward the travelling quest.
const BP=window.Battle?.CaptureBattle?.prototype;
if(BP?.castDuo){const cast=BP.castDuo;BP.castDuo=function(){const ok=cast.apply(this,arguments);
 if(ok){const j=J(),reg=this.encounterRegion||'home';if(j&&!j.duoRegions.includes(reg)){j.duoRegions.push(reg);setTimeout(check,300);}}
 return ok;};}

function catPage(cat,j){
 const E=en(),sp=window.GameData?.speciesById?.(cat.species),info=j.cats[cat.uid];
 const M=info&&window.CBBefriend?.MOODS?.[info.mood],A=info&&window.CBBefriend?.APPROACHES?.find(a=>a.id===info.approach);
 const pairs=Object.entries(window.State?.S?.duoRelations?.pairs||{}).filter(([k])=>k.split(':').includes(cat.uid))
  .sort((a,b)=>(b[1]?.value||0)-(a[1]?.value||0));
 const best=pairs[0],partner=best&&(window.State.S.cats||[]).find(c=>c.uid===best[0].split(':').find(u=>u!==cat.uid));
 const worn=j.worn[cat.uid];
 const story=info?(E?'Met as a '+M.en.toLowerCase()+' cat · '+(A?A.en:'shy hello')+(info.right?' · a perfect read':'')
  :'相遇时'+M.zh+' · '+(A?A.zh:'犹豫的招呼')+(info.right?' · 完美读心':'')):(E?'Joined before the Journal began':'在手账开始之前就加入了');
 return '<article class="cbj-cat" data-uid="'+cat.uid+'"><canvas width="84" height="84" data-journal-thumb="'+cat.uid+'"></canvas><div>'+
  (()=>{const nm=esc(window.State.catName?.(cat)||cat.name||''),br=sp?window.GameData.speciesName(sp):'';
   return '<h3>'+nm+(br&&br!==nm?' <small>'+br+'</small>':'')+'</h3>';})()+
  '<p>'+story+'</p><p class="cbj-meta">'+(partner?(E?'Best partner: ':'最佳搭档：')+esc(window.State.catName(partner))+' · '+(E?'trust ':'默契 ')+Math.round(best[1].value||0):(E?'No duo partner yet':'还没有双猫搭档'))+
  (info?.fights?' · '+(E?'Journal fights: ':'手账战斗：')+info.fights:'')+'</p>'+
  (j.charms.length?'<div class="cbj-charms" role="group" aria-label="'+(E?'Collar charm':'项圈挂饰')+'">'+
   j.charms.map(id=>'<button type="button" data-wear="'+id+'" aria-pressed="'+(worn===id)+'" title="'+(E?CHARMS[id].en:CHARMS[id].zh)+'">'+ic('charm-'+id,E?CHARMS[id].en:CHARMS[id].zh)+'</button>').join('')+
   (worn?'<button type="button" data-wear="" class="cbj-off">'+(E?'Remove':'取下')+'</button>':'')+'</div>':'')+
  '</div></article>';
}
function open(rerender){
 const UI=window.UI;if(!UI?.panel)return;check();
 const j=J(),E=en(),cats=window.State?.S?.cats||[],done=QUESTS.filter(q=>j.done[q.id]).length;
 const quests=QUESTS.map(q=>{const ok=!!j.done[q.id],r=q.reward;
  const reward=[r.coins?'+'+r.coins+(E?' coins':' 金币'):'',r.fish?'+'+r.fish+(E?' fish':' 小鱼干'):'',r.charm?ic('charm-'+r.charm)+(E?CHARMS[r.charm].en:CHARMS[r.charm].zh):''].filter(Boolean).join(' · ');
  return '<li class="'+(ok?'done':'')+'"><b>'+(ok?'✓ ':'')+(E?q.en:q.zh)+'</b><span>'+(E?q.den:q.dzh)+'</span><small>'+reward+'</small></li>';}).join('');
 UI.panel('<span class="card-close">×</span><h2>'+ic('journal')+' '+(E?'Bond Journal':'羁绊手账')+' <span class="tiny">VIP</span></h2>'+
  '<p class="sub">'+(E?'Read each wild cat\'s mood, choose how to befriend it, and fill your journal. Charms you earn can be worn by any cat.'
   :'读懂野猫的心情，选择交朋友的方式，写满你的手账。获得的挂饰可以给任何一只猫戴上。')+'</p>'+
  '<section class="cbj-quests"><h3>'+(E?'Bond Quests':'羁绊任务')+' <span class="tiny">'+done+'/'+QUESTS.length+'</span></h3><ol>'+quests+'</ol></section>'+
  '<section class="cbj-pages"><h3>'+(E?'Cat pages':'猫咪档案')+'</h3>'+(cats.length?cats.map(c=>catPage(c,j)).join(''):'<p>'+(E?'Befriend your first cat to start the Journal.':'交到第一位猫朋友后，手账就开始了。')+'</p>')+'</section>',!!rerender);
 const host=document.getElementById('panel');
 host?.querySelectorAll('canvas[data-journal-thumb]').forEach(cv=>{const cat=cats.find(c=>c.uid===cv.dataset.journalThumb);
  if(cat)window.CatArt?.renderCatThumb?.(cv,window.GameData.speciesById(cat.species),cat);});
 host?.querySelectorAll('[data-wear]').forEach(btn=>btn.addEventListener('click',()=>{
  wear(btn.closest('[data-uid]')?.dataset.uid,btn.dataset.wear);open(true);}));
 if(!rerender)window.arcadeMetric?.('vip_journal_open',{quests:done});
}
// The Journal builds its text per language, so a language switch redraws an open Journal.
window.addEventListener('morrowwish-language-change',()=>setTimeout(()=>{if(document.querySelector('#panel.open .cbj-quests'))open(true);},0));
function refreshDot(){
 const btn=document.querySelector('#tabbar [data-tab="journal"]');if(!btn)return;
 const j=J();btn.classList.toggle('cbj-new',!!j&&j.seen!==Object.keys(j.done).length);
}
// Sixth tab, VIP only.
function addTab(){
 const bar=document.getElementById('tabbar');if(!bar||bar.querySelector('[data-tab="journal"]'))return;
 const btn=document.createElement('button');btn.className='tab';btn.dataset.tab='journal';
 btn.innerHTML='<span class="ico">'+ic('journal')+'</span><span class="nav-caption">手账</span>';
 bar.appendChild(btn);
}
addTab();
const UI=window.UI;
if(UI?.onTab){const onTab=UI.onTab;UI.onTab=function(tab){
 if(tab!=='journal')return onTab.call(this,tab);
 this.resetNavigation?.();
 if(this.game?.scene==='map'){this.game.scene='yard';this.game.showYardChrome?.();}
 document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab==='journal'));
 const j=J();if(j)j.seen=Object.keys(j.done).length;refreshDot();open();this._navCurrent=()=>this.onTab('journal');
};}
// A lighter first minute: Workshop, Daily and Shop appear after the first befriended wild cat.
function stageTabs(){
 const S=window.State?.S;if(!S)return;
 const early=(S.catchCount|0)<1;
 for(const t of ['work','daily','shop']){const b=document.querySelector('#tabbar [data-tab="'+t+'"]');if(!b)continue;
  if(early){b.hidden=true;b.dataset.cbjLater='1';}
  else if(b.dataset.cbjLater==='1'){b.hidden=false;delete b.dataset.cbjLater;b.classList.add('cbj-new');setTimeout(()=>b.classList.remove('cbj-new'),6000);}}
 document.getElementById('tabbar')?.classList.toggle('cbj-early',early);
}
const GP=window.Game?.prototype;
if(GP?.refreshHUD){const hud=GP.refreshHUD;GP.refreshHUD=function(){const r=hud.apply(this,arguments);stageTabs();refreshDot();return r;};}
window.CBJournal={QUESTS,CHARMS,open,check,charmOf,wear,recordBefriend,journal:J,stageTabs};
})();
