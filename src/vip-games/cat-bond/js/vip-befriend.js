/* Cat Bond VIP: the Befriend Moment. The fight changes the wild cat's mood; when its spirit runs out the
   player chooses Play, Soothe or Treat. The right choice befriends it with a bonus and is required for an S. */
(function(){
'use strict';
const P=window.Battle?.CaptureBattle?.prototype;if(!P)return;
const MOODS={
 playful:{approach:'play',zh:'想玩',en:'Playful',hintZh:'它的尾巴甩来甩去，眼睛跟着你转',hintEn:'Its tail swishes and its eyes follow your every move',color:'#f6b26b'},
 shy:{approach:'soothe',zh:'害羞',en:'Shy',hintZh:'它缩成一团，耳朵贴在脑后',hintEn:'It is curled up small, ears pressed flat',color:'#9fc5e8'},
 hungry:{approach:'treat',zh:'饿了',en:'Hungry',hintZh:'它的肚子咕咕叫，一直在东嗅西嗅',hintEn:'Its tummy is rumbling and it keeps sniffing around',color:'#b6d7a8'}
};
const APPROACHES=[
 {id:'play',zh:'逗它玩',en:'Play',icon:'approach-play',key:'1'},
 {id:'soothe',zh:'安抚',en:'Soothe',icon:'approach-soothe',key:'2'},
 {id:'treat',zh:'喂小鱼干',en:'Treat',icon:'approach-treat',key:'3',cost:1}
];
const PICK_SECONDS=8,INPUT_GUARD_MS=450;
// Treat costs a fish; mastery rematches make it free. At 0 fish it is not a free Treat (core-loop audit, section 2):
// it becomes 「求它跟你走」, which still befriends (nothing locks) but never counts as a right read: no S, no coins.
const treatCost=b=>b?.masteryChallenge||(window.State?.S?.fish||0)<1?0:1;
const askAlong=b=>!b?.masteryChallenge&&(window.State?.S?.fish||0)<1;
const en=()=>window.MorrowwishI18n?.get?.()!=='zh';
function temperament(sp){
 const el=window.Skills?.elementOf?.(sp?.id)||'';
 return el==='fire'||el==='elec'?'playful':el==='water'||el==='dark'?'shy':'hungry';
}
function totals(b){let hp=0,max=0;for(const e of b.enemies||[]){max+=e.maxhp||0;hp+=e.alive?Math.max(0,e.hp):0;}return {hp,max};}
function setMood(b,mood,why){
 // Once the pick has resolved the mood no longer matters (director at 72dbbc75: 心情变了：想玩 fired right after 收服成功！).
 const m=b.vipMood;if(!m||m.mood===mood||b.befriendResult||b.done)return;
 m.mood=mood;m.changedAt=b.t;m.changes++;m.why=why;m.flash=1.2;
 const M=MOODS[mood];
 // Always said in words (director at cf7fcaeb5: the bubble went 饿了 → 想玩 with no word); the battle
 // notice filter keeps 心情变了 / Mood changed, and it stays up long enough to read.
 b.game?.toast?.(en()?'💭 Mood changed: '+M.en+' · '+M.hintEn:'💭 心情变了：'+M.zh+' · '+M.hintZh);
}
P.vipInitMood=function(){
 if(this.vipMood)return;
 const start=temperament(this.wild);
 this.vipMood={mood:start,start,changes:0,changedAt:0,flash:0,history:[],dodges:this.perfectDodges||0,combo8:false,hungry:false};
};
const update=P.update;
P.update=function(dt){
 this.vipInitMood();
 if(this.befriendPick){tickPick(this,dt);return;}
 const r=update.call(this,dt);
 const m=this.vipMood;if(!m||this.done)return r;
 // The pick can open inside update(); its card already shows the mood, so this frame's combo or
 // dodge must not flip it afterwards (director at cf7fcaeb5: card 饿了, bubble 想玩, Treat wrong).
 if(this.befriendPick)return r;
 m.flash=Math.max(0,m.flash-dt);
 const {hp,max}=totals(this);
 m.history.push([this.t,hp]);while(m.history.length&&this.t-m.history[0][0]>2)m.history.shift();
 if(max>0&&m.history.length&&m.history[0][1]-hp>=max*.35){setMood(this,'shy','burst');m.history.length=0;}
 if((this.perfectDodges||0)>m.dodges){m.dodges=this.perfectDodges;setMood(this,'playful','dodge');}
 if((this.combo||0)>=8&&!m.combo8){m.combo8=true;setMood(this,'playful','combo');}
 if((this.combo||0)<8)m.combo8=false;
 if(this.t>=40&&!m.hungry){m.hungry=true;setMood(this,'hungry','time');}
 return r;
};
const startCapture=P.startCaptureSeq;
P.startCaptureSeq=function(){
 this.vipInitMood();
 if(this.befriendResult)return startCapture.call(this);
 openPick(this);
};
function openPick(b){
 const tries=b._befriendTries||(b._befriendTries=[]);
 b.befriendPick={t:PICK_SECONDS,max:PICK_SECONDS,second:tries.length>0,openedAt:performance.now()};
 window.MorrowwishAudio?.effect?.('capture');
 renderPick(b);
}
function closePick(b){b.befriendPick=null;document.getElementById('cb-befriend')?.remove();document.removeEventListener('keydown',b._befriendKeys,true);}
function choose(b,id,timeout=false){
 if(!b.befriendPick)return;
 // Clicks and keys still flying from the fight must not pick for the player.
 if(!timeout&&performance.now()-b.befriendPick.openedAt<INPUT_GUARD_MS)return;
 const A=APPROACHES.find(a=>a.id===id),ask=!timeout&&!!A?.cost&&askAlong(b);
 const m=b.vipMood,right=MOODS[m.mood].approach===id&&!ask;
 // The fish HUD is hidden in a fight, so the notice itself says the fish was spent (scorer A at 94a31cc6, self-check).
 let paid='';
 if(A?.cost&&!timeout&&treatCost(b)){window.State.S.fish-=1;b.game?.refreshHUD?.();paid=en()?' · −1 fish ('+window.State.S.fish+' left)':' · −1 小鱼干（还剩 '+window.State.S.fish+'）';}
 const second=b.befriendPick.second;
 closePick(b);
 if(timeout||right||second||ask){
  document.querySelectorAll?.('#toasts .toast')?.forEach?.(t=>{if(/心情变了|Mood changed/.test(t.textContent))t.remove();});
  b.befriendResult={approach:timeout?null:id,mood:m.mood,start:m.start,right:!timeout&&right&&!second,askAlong:ask,
   timeout,firstTry:!second,changes:m.changes,tries:(b._befriendTries||[]).length+1};
  b.game?.toast?.((b.befriendResult.right?(en()?'Perfect! It trusts you completely.':'完美！它完全信任你了。')
   :ask?(en()?'It comes along. No fish, so no S and no coins this time.':'它跟你走了。没有小鱼干：这次没有 S 和金币。')
   :(en()?'It comes along, a little unsure.':'它跟你走了，还有点犹豫。'))+paid);
  window.arcadeMetric?.('vip_befriend_choice',{mood:m.mood,approach:id||'timeout',right:b.befriendResult.right});
  startCapture.call(b);
  return;
 }
 // Wrong first approach: the cat springs back a little and the fight goes on.
 b._befriendTries.push(id);
 const e=b._lastDropped||b.enemies?.[b.enemies.length-1];
 if(e){
  e.alive=true;e.captured=false;e.hp=Math.max(1,(e.maxhp||1)*.3);e.inv=1.2;e.pose='idle';e._befriendHopUntil=b.t+1.2;
  // Burns and other statuses end, and the HP history clears, so nothing (rewind included) drops it straight back.
  if(e.status){for(const tg of Object.keys(e.status))e.tags=(e.tags||[]).filter(t=>t!==tg);e.status={};}
  if(Array.isArray(e._hpHist))e._hpHist.length=0;
  // Hop a short way back from the nearest fighter, staying inside the arena.
  const f=(b.team||[]).filter(x=>x.alive).sort((u,v)=>Math.hypot(u.x-e.x,u.y-e.y)-Math.hypot(v.x-e.x,v.y-e.y))[0];
  if(f){const dx=e.x-f.x,dy=e.y-f.y,d=Math.hypot(dx,dy)||1,W=b.W||960,H=b.H||600,top=b.topMargin??H*.3,bottom=H-(b.bottomMargin??90);
   e.x=Math.max(60,Math.min(W-60,e.x+dx/d*56));e.y=Math.max(top,Math.min(bottom,e.y+dy/d*36));}
 }
 b.captureReady=false;b._lastDropped=null;
 // What the miss cost, said at once (GAMEPLAY-PLAN addendum day4): the read bonus and the S, plus the next step.
 b.game?.toast?.((en()?'Not quite! It hops away: the read bonus and S are gone. Empty its spirit again, then pick by mood.':'不太对！它跳开了：读心奖励和 S 评价没了。再打空斗志，按心情重选。')+paid);
 window.arcadeMetric?.('vip_befriend_choice',{mood:m.mood,approach:id,right:false});
}
// The pick is the player's moment (stranger at 449c9f1f: under Auto it resolved itself before a tap): the fight stays
// paused and nothing picks for the player, however long it takes.
// The card always shows the live mood: if it ever differs from what is drawn, draw it again.
function tickPick(b,dt){if(b.befriendPick&&b.befriendPick.mood!==b.vipMood?.mood)renderPick(b);}
function renderPick(b){
 document.getElementById('cb-befriend')?.remove();
 if(b._befriendKeys)document.removeEventListener('keydown',b._befriendKeys,true);
 const m=b.vipMood,M=MOODS[m.mood],E=en(),p=b.befriendPick,tried=b._befriendTries||[];
 p.mood=m.mood;
 const ic=n=>window.CBIcons?.html?.(n,'')||'',coarse=matchMedia('(pointer:coarse)').matches,cost=treatCost(b);
 const box=document.createElement('div');box.id='cb-befriend';box.setAttribute('role','dialog');
 box.setAttribute('aria-label',E?'How will you befriend it?':'你要怎样和它交朋友？');
 const hint=p.second?(E?M.hintEn+'. Any approach works now.':M.hintZh+'。现在任何方式都可以。'):(E?M.hintEn:M.hintZh);
 box.innerHTML='<div class="cbb-card"><div class="cbb-mood" style="--mood:'+M.color+'">'+ic('mood-'+m.mood)+
  '<b>'+(E?'Mood: ':'心情：')+(E?M.en:M.zh)+'</b></div><p class="cbb-title">'+(E?'Its spirit is calm. How will you befriend it?':'它的斗志平静下来了。你要怎样和它交朋友？')+
  '</p><p class="cbb-hint">'+hint+'</p><div class="cbb-row">'+APPROACHES.map(a=>{
   const off=tried.includes(a.id);
   const ask=a.cost&&askAlong(b);
   return '<button type="button" data-approach="'+a.id+'"'+(off?' disabled':'')+'>'+ic(a.icon)+'<span>'+(ask?(E?'Ask it along':'求它跟你走'):(E?a.en:a.zh))+
    '</span><small>'+(ask?(E?'free · no S, no coins':'免费 · 无 S、无金币'):a.cost&&cost?(E?'1 fish':'1 小鱼干'):coarse||a.cost?(E?'free':'免费'):(E?'key ':'按键 ')+a.key)+'</small></button>';}).join('')+
  '</div><p class="cbb-foot">'+
  (b.masteryChallenge?(E?'Rematch: the right read is needed for S. No coins or bond here.':'重赛：选对才能拿 S，不发金币和默契。')
   :p.second?(E?'Second try: it joins you, but the read bonus and S grade are gone.':'第二次机会：它会跟你走，但没有读心奖励，也拿不到 S。')
   :(E?'Right choice: +15 bond, +12 coins and an S grade is possible.':'选对了：默契 +15、金币 +12，并且可以拿到 S 评价。'))+
  // Nothing picks for the player (stranger at 449c9f1f), and the card says so (director, day4 addendum).
  '<br><span class="cbb-untimed">'+(E?'No time limit: take your time.':'不限时，慢慢选。')+'</span></p></div>';
 (document.getElementById('stage')||document.body).appendChild(box);
 // One tap always counts (stranger at fe2be84e: Soothe needed two taps because a tap inside the input
 // guard was dropped). A click needs a fresh press on the button itself, so a fight hold released over the
 // box never lands here; a real tap that comes early is kept and applied when the guard ends.
 box.querySelectorAll('[data-approach]').forEach(btn=>btn.addEventListener('click',ev=>{ev.stopPropagation();
  const pick=b.befriendPick;if(!pick||pick.queued)return;
  const wait=INPUT_GUARD_MS-(performance.now()-pick.openedAt);
  if(wait>0){pick.queued=true;btn.classList.add('is-chosen');setTimeout(()=>{if(b.befriendPick===pick)choose(b,btn.dataset.approach);},wait+10);return;}
  choose(b,btn.dataset.approach);}));
 b._befriendKeys=ev=>{const a=APPROACHES.find(x=>x.key===ev.key);if(!a||!b.befriendPick)return;
  const btn=box.querySelector('[data-approach="'+a.id+'"]');if(btn&&!btn.disabled){ev.preventDefault();ev.stopPropagation();choose(b,a.id);}};
 document.addEventListener('keydown',b._befriendKeys,true);
 setTimeout(()=>{if(box.isConnected)box.querySelector('[data-approach]:not([disabled])')?.focus?.({preventScroll:true});},INPUT_GUARD_MS);
}
// Mood badge over the wild cat.
const draw=P.draw;
P.draw=function(ctx){
 const r=draw.call(this,ctx);
 const m=this.vipMood;if(!m||this.done||this.duoCinematic)return r;
 const e=(this.enemies||[]).find(x=>x.alive)||this._lastDropped;if(!e)return r;
 const im=window.CBIcons?.named?.['mood-'+m.mood];if(!im?.complete)return r;
 // Sits beside the name tag (which spans about ±55 px above the head), never on it.
 const M=MOODS[m.mood],pop=1+.35*Math.max(0,m.flash-.8)/.4,s=24*pop,side=e.x+76+36>(this.W||ctx.canvas.width)?-1:1,x=e.x+side*76,y=e.y-58;
 ctx.save();ctx.globalAlpha=.96;ctx.fillStyle='#fffaf0e6';ctx.strokeStyle=M.color;ctx.lineWidth=2.5;
 ctx.beginPath();ctx.arc(x,y,s*.72,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.drawImage(im,x-s/2,y-s/2,s,s);
 ctx.font='800 11px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#fffaf0';ctx.fillStyle='#5b4636';
 const label=en()?M.en:M.zh;ctx.strokeText(label,x,y+s*.72+12);ctx.fillText(label,x,y+s*.72+12);
 ctx.restore();return r;
};
// The wrong-pick hop is a real breather: no hit lands during it (statuses were cleared at the revive).
const hurt=P.hurtEnemy;
if(hurt)P.hurtEnemy=function(e){if(e&&e._befriendHopUntil>this.t)return;return hurt.apply(this,arguments);};
// The dialog is built per language, so a language switch rebuilds an open one.
window.addEventListener('morrowwish-language-change',()=>setTimeout(()=>{const b=window.__game?.battle;if(b?.befriendPick)renderPick(b);},0));
const finish=P.finish;
P.finish=function(win){closePick(this);return finish.call(this,win);};
// Grading and rewards in Game.
const G=window.Game?.prototype;
if(G){
 const grade=G.gradeBattle;
 G.gradeBattle=function(b){
  const out=grade.call(this,b),res=b?.befriendResult||null;out.befriend=res;
  if(out.grade==='S'&&!res?.right){out.grade='A';out.bonusCoins=24;out.bonusFish=1;out.befriendCapped=true;}
  if(res&&b.masteryChallenge)res.practice=true;
  if(res?.right&&!res.practice&&!b._befriendPaid){b._befriendPaid=true;out.bonusCoins+=12;}
  return out;
 };
 const mastery=G.recordBattleMastery;
 G.recordBattleMastery=function(wild,performance,cat){
  const r=performance?.befriend;
  if(r&&!r.practice){
   if(r.right&&cat)cat.affinity=Math.min(100,(cat.affinity||0)+15);
   window.CBJournal?.recordBefriend?.(wild,performance,cat);
  }
  return mastery.call(this,wild,performance,cat);
 };
}
function resultLine(perf,E){
 const r=perf?.befriend;if(!r)return '';
 const M=MOODS[r.mood],A=APPROACHES.find(a=>a.id===r.approach);
 const how=r.timeout?(E?'you hesitated':'你犹豫了'):(E?A.en:A.zh);
 const text=r.practice?(r.right?(E?'Rematch read: '+M.en+' cat × '+how+'. Right!':'重赛读心：'+M.zh+'的猫 × '+how+'，选对了！')
   :(E?'Rematch read: '+M.en+' cats want '+APPROACHES.find(a=>a.id===M.approach).en+'.':'重赛读心：'+M.zh+'的猫想要「'+APPROACHES.find(a=>a.id===M.approach).zh+'」。'))
  :!r.firstTry&&!r.timeout?(E?'Befriended on the second try: '+M.en+' cat × '+how+'. Only a right first read earns S':
   '第二次才交上朋友：'+M.zh+'的猫 × '+how+'。第一次就选对才能拿 S')
  :r.right?(E?'Befriended: '+M.en+' cat × '+how+'. Perfect read! +12 coins, +15 bond':'交友：'+M.zh+'的猫 × '+how+'，读懂它了！金币 +12、默契 +15')
  :(E?'Befriended: '+M.en+' cat × '+how+'. '+M.en+' cats want '+APPROACHES.find(a=>a.id===M.approach).en+'; S needs the right read':
   '交友：'+M.zh+'的猫 × '+how+'。'+M.zh+'的猫想要「'+APPROACHES.find(a=>a.id===M.approach).zh+'」；选对才能拿 S');
 return '<small class="grade-explain cbb-result'+(r.right?' right':'')+'">'+text+'</small>';
}
window.CBBefriend={MOODS,APPROACHES,temperament,PICK_SECONDS,choose,resultLine};
})();
