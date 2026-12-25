/* Cat Bond VIP: the Befriend Moment. The fight changes the wild cat's mood; when its spirit runs out the
   player chooses Play, Soothe or Treat. The right choice befriends it with a bonus and is required for an S.
   cb-8 (GAMEPLAY-PLAN addendum cb-8): 小鱼干 is the price of certainty. Play and Soothe are free reads; Treat is
   🐠1 on a Hungry cat (a read, S possible) and 🐠1 on any other mood (always befriends, no S; director day5 bot ruling).
   Below the price it is
   「求它跟你走」 (befriends, no S, no coins). Befriend fish comes only from reading: a right free read +2, an S +1. */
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
// Treat's price and what it buys (cb-8 line 2). Mastery rematches and a second try make it free.
// 'read': Hungry, 🐠1, a right read. 'sure': other moods, 🐠1, always befriends, no S. 'ask': fish below the price,
// 「求它跟你走」, befriends, no S, no coins (director 16:25Z: 0 or 1 fish alike). 'free': rematch / second try.
const fishNow=()=>window.State?.S?.fish||0;
const catches=()=>window.State?.S?.catchCount||0;
// 🐠1 on every mood: the choice bot at 100 runs per cell (director's third ruling) kept 🐠1, not 🐠2.
function treatPrice(b){return 1;}
// From encounter 3 (director, day5 P1) the second card is a real stake: it needs the right read or a sure Treat, and
// a second miss sends the cat back into the grass. Encounters 1-2 keep the free second try (the B2 guard).
const stakes=b=>!b?.masteryChallenge&&catches()>=4;   // hard bar A (rev 2): a second miss runs from fight 5
// First-play steer (PA 12-24, owner: 「难度很高」): fight 5, the first fight where a second miss runs, forgives that miss once
// per save (a Hungry start leaves both free cards wrong); the cat comes along unsure and the card says so before the pick.
// Fight 5 only: from fight 6 a player who never reads still loses cats (choice bot: always-read stays ≥ 5% below mixed).
const graceLeft=()=>!window.State?.S?.vipRunGrace&&catches()===4;
function treatMode(b){
 if(b?.masteryChallenge)return 'free';
 if(b?.befriendPick?.second&&!stakes(b))return 'free';
 if(b?.befriendPick?.second&&fishNow()<treatPrice(b))return 'none';
 if(fishNow()<treatPrice(b))return 'ask';
 return b?.vipMood?.mood==='hungry'?'read':'sure';
}
const en=()=>window.MorrowwishI18n?.get?.()!=='zh';
// Encounter 1 is a Hungry cat (the fish lesson: 🐠 5 → 4); encounter 2 is never Hungry (a free read pays +2 🐠)
// (cb-8 line 6). From encounter 3 a cat starts in its breed's mood and only the fight steers it.
const firstLesson=b=>!b?.masteryChallenge&&catches()<=2;   // hard bar A (rev 2): fights 1-3 keep the guided Hungry card
const noHungry=b=>!b?.masteryChallenge&&catches()===3;   // hard bar A (rev 2): fight 4 is the first read
function temperament(sp){
 const el=window.Skills?.elementOf?.(sp?.id)||'';
 return el==='fire'||el==='elec'?'playful':el==='water'||el==='dark'?'shy':'hungry';
}
// Nerve (director 16:31Z, day5 item 1: by cat 3 the Ultimate made every cat Shy, so the pick was "just Soothe").
// Each breed has a fixed nerve of 1-3: each Ultimate finish adds one 🙈 pip, and the cat turns Shy only when the pips reach it.
function nerveOf(sp){const id=String(sp?.id||'');let h=2166136261;for(let i=0;i<id.length;i++){h^=id.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return 1+h%3;}
// The mood a wild cat starts with, also shown on the prep card before the fight.
function startMood(sp,mastery=false){
 const t=temperament(sp);
 if(!mastery&&catches()<=2)return 'hungry';   // hard bar A (rev 2): fights 1-3 add no card skill
 if(!mastery&&catches()===3&&t==='hungry')return 'playful';
 return t;
}
function totals(b){let hp=0,max=0;for(const e of b.enemies||[]){max+=e.maxhp||0;hp+=e.alive?Math.max(0,e.hp):0;}return {hp,max};}
function setMood(b,mood,why){
 // Once the pick has resolved the mood no longer matters (director at 72dbbc75: 心情变了：想玩 fired right after 收服成功！).
 const m=b.vipMood;if(!m||m.mood===mood||b.befriendResult||b.done)return;
 m.mood=mood;m.changedAt=b.t;m.changes++;m.why=why;m.flash=1.2;
 // Shy from your own Ultimate is a scared cat: Soothe still befriends it, but no S and no read fish (director, rev 120).
 m.ultShy=mood==='shy'&&why==='ult';
 const M=MOODS[mood];
 // Always said in words (director at cf7fcaeb5: the bubble went 饿了 → 想玩 with no word); the battle
 // notice filter keeps 心情变了 / Mood changed, and it stays up long enough to read.
 // Rule H1: the cause, in the same line (a close dodge, a long combo, an Ultimate).
 const cause={dodge:['险险躲开了 → ','Close dodge → '],combo:['连击 8 → ','8-hit combo → '],ult:['必杀吓到它了 → ','Your Ultimate scared it → ']}[why];
 // Hard bar B (day7): one short line; the card's mood bubble carries the tell.
 b.game?.toast?.(en()?'💭 '+(cause?cause[1]:'')+'Mood changed: '+M.en:'💭 '+(cause?cause[0]:'')+'心情变了：'+M.zh);
}
P.vipInitMood=function(){
 if(this.vipMood)return;
 const start=startMood(this.wild,!!this.masteryChallenge);
 this.vipMood={mood:start,start,changes:0,changedAt:0,flash:0,history:[],dodges:this.perfectDodges||0,combo8:false,hungry:false,
  pinned:firstLesson(this),noHungry:noHungry(this),nerve:nerveOf(this.wild),shyPips:0};
};
const update=P.update;
// First-play steer (PA 12-24): 斗志 and 韧性 were never said. Fights 1-2 gloss both labels in place (a data-gloss
// attribute that the CSS prints after the label; game.js owns the label text and never touches the attribute).
function glossLine(b){try{
 const sp=document.getElementById?.('battle-spirit-label'),po=document.getElementById?.('battle-poise-label');
 const on=!b.masteryChallenge&&catches()<=1&&!b.done,E=en();
 const set=(n,t)=>{if(!n)return;if(t){if(n.getAttribute?.('data-gloss')!==t)n.setAttribute?.('data-gloss',t);}else if(n.hasAttribute?.('data-gloss'))n.removeAttribute?.('data-gloss');};
 set(sp,on?(E?': 0 = befriend':'：打空就能交朋友'):'');
 // Only while the label reads 韧性 / POISE; a 虚弱 / 破防 status says itself.
 set(po,on&&/(韧性|POISE)$/.test(po?.textContent||'')?(E?': 0 = stagger':'：打破它会虚弱'):'');
}catch(e){}}
P.update=function(dt){
 this.vipInitMood();
 fishChip(this);
 glossLine(this);
 if(this.befriendPick){tickPick(this,dt);return;}
 const r=update.call(this,dt);
 const m=this.vipMood;if(!m||this.done)return r;
 if(m.pinned)return r;
 // The pick can open inside update(); its card already shows the mood, so this frame's combo or
 // dodge must not flip it afterwards (director at cf7fcaeb5: card 饿了, bubble 想玩, Treat wrong).
 if(this.befriendPick)return r;
 m.flash=Math.max(0,m.flash-dt);
 const {hp,max}=totals(this);
 m.history.push([this.t,hp]);while(m.history.length&&this.t-m.history[0][0]>2)m.history.shift();
 // One 🙈 only when the Ultimate's own hit ends the fight (director 19:55Z / 21:44Z day5d 1: the KO source, not a time
 // window): resolveHit below records whether the last landed hit on a wild cat was the Ultimate's; startCaptureSeq reads it.
 // Ult-Shy is sticky for the encounter (rev 148 item 4), so 「拿不到 S」 comes true: a dodge or a combo does not undo it.
 if((this.perfectDodges||0)>m.dodges){m.dodges=this.perfectDodges;if(!m.ultShy)setMood(this,'playful','dodge');}
 if((this.combo||0)>=8&&!m.combo8){m.combo8=true;if(!m.ultShy)setMood(this,'playful','combo');}
 if((this.combo||0)<8)m.combo8=false;
 // No time rule (director, day5: Hungry at 30 s made most late cats Hungry, and at 0 fish a Hungry cat pays nothing,
 // a poverty trap the choice bot found). Hungry is each breed's own starting mood; the fight steers to Playful / Shy.
 return r;
};
// Supervisor 22:4xZ item 1: most cats have no Ultimate skill; their Claw Cyclone hurts through hurtEnemy directly,
// so the KO source is also read there: a hit inside the Ultimate cast counts as an Ultimate hit, any other as not.
const ultimate=P.ultimate,hurtEnemy=P.hurtEnemy;
if(ultimate)P.ultimate=function(...a){this._inUltCast=true;try{return ultimate.apply(this,a);}finally{this._inUltCast=false;}};
if(hurtEnemy)P.hurtEnemy=function(e,dmg,...a){const before=e?.hp;const r=hurtEnemy.call(this,e,dmg,...a);
 if(e&&(this.enemies||[]).includes(e)&&e.hp<before){this._lastHitUlt=!!this._inUltCast;this._lastHitE=e;this._lastHitHp=e.hp;}return r;};
const resolveHit=P.resolveHit;
P.resolveHit=function(target,side,skill,...a){const r=resolveHit?resolveHit.call(this,target,side,skill,...a):undefined;
 if(side==='me'&&target&&(this.enemies||[]).includes(target)&&!(r&&r.dealt===0)){this._lastHitUlt=!!(skill&&skill.ultCost>0)||!!this._inUltCast;this._lastHitE=target;this._lastHitHp=target.hp;}
 return r;};
// The 「！」 contact swipe never spawns a projectile, so battle.js's perfect dodge (a wild shot within 40 px) misses it.
// Dodging a swipe that is about to land counts as the close dodge the steer line names (director rev 148 item 6).
const dodge=P.dodge;
P.dodge=function(f,...a){const me=this.me?.(),who=f||me,before=this.perfectDodges||0;
 // Exactly the 「！」 cue's condition (battle.js draw): a telegraph, or a swipe wind-up 0 < swipeCd < 1.0 within 170 px.
 const threat=who&&who===me&&typeof this.warnCue==='function'&&(this.enemies||[]).some(e=>this.warnCue(e,who));
 // Plan rev 5 §1 move 2 (copy only): a dodge at a 「！」 is graded with a word over my cat, the same frame. 「刚好！」 is
 // the cue's last 0.25 s before the swipe lands (or the telegraph fires); any other counted dodge is 「闪开了」.
 // battle.js's own 完美闪避 (a shot within 40 px) keeps its line, so no second word is drawn over it.
 const left=threat?Math.min(...(this.enemies||[]).filter(e=>this.warnCue(e,who)).map(e=>e.telegraph>0?e.telegraph:e._windT>0?e._windT:e.swipeCd)):null;
 const r=dodge?dodge.call(this,f,...a):false;
 if(r!==false&&threat&&(this.perfectDodges||0)===before){const best=left<=.25;this._dodgeWord=best?'best':'ok';
  this.vfx?.text?.(who.x,who.y-66,best?(en()?'Perfect!':'刚好！'):(en()?'Dodged':'闪开了'),best?'#ffd65c':'#bfe8ff',best?20:16);}
 const m=this.vipMood;
 if(r!==false&&threat&&(this.perfectDodges||0)===before&&m&&!m.pinned&&!m.ultShy&&!this.befriendPick)setMood(this,'playful','dodge');
 return r;};
// Plan rev 5 K2: battle.js also empties the spirit outside these two paths (the DoT tick, the 回溯 rewind, the 85 s
// time cap). Those write e.hp directly, so an Ultimate KO needs the last tracked hit to be the Ultimate's AND no
// untracked damage since it (the cat's hp is still what that hit left), on the cat that dropped last.
function ultFinished(b){const e=b._lastHitE;
 return !!b._lastHitUlt&&!!e&&!(e.hp<(b._lastHitHp??e.hp))&&(!b._lastDropped||b._lastDropped===e);}
function ultPip(b){
 b._lastHitUlt=false;const m=b.vipMood;if(!m||m.pinned||m.mood==='shy'||b.done)return;
 m.shyPips=Math.min(m.nerve,(m.shyPips||0)+1);m.pipFlash=1;
 if(m.shyPips>=m.nerve)setMood(b,'shy','ult');
 else b.game?.toast?.(en()?'🙈 It flinched at the Ultimate ('+m.shyPips+'/'+m.nerve+'): fill every 🙈 and it turns Shy':'🙈 必杀吓到它了（'+m.shyPips+'/'+m.nerve+'）：🙈 填满就会害羞');
}
const startCapture=P.startCaptureSeq;
P.startCaptureSeq=function(){
 this.vipInitMood();
 // An Ultimate that empties the spirit counts before the card reads the mood.
 if(ultFinished(this)&&!this.befriendResult){if(this.vipMood?.pinned)this._ultKO=true;ultPip(this);}
 if(this.befriendResult)return startCapture.call(this);
 openPick(this);
};
function openPick(b){
 const tries=b._befriendTries||(b._befriendTries=[]);
 b.befriendPick={t:PICK_SECONDS,max:PICK_SECONDS,second:tries.length>0,openedAt:performance.now()};
 // No toast shows while the card is open (cb-8 line 8): they wait under it and show after the pick.
 document.body?.classList?.add?.('cb-befriend-open');
 window.MorrowwishAudio?.effect?.('capture');
 renderPick(b);
}
function closePick(b){b.befriendPick=null;document.getElementById('cb-befriend')?.remove();document.removeEventListener('keydown',b._befriendKeys,true);
 document.body?.classList?.remove?.('cb-befriend-open');}
function choose(b,id,timeout=false){
 if(!b.befriendPick)return;
 // Clicks and keys still flying from the fight must not pick for the player.
 if(!timeout&&performance.now()-b.befriendPick.openedAt<INPUT_GUARD_MS)return;
 const m=b.vipMood,A=APPROACHES.find(a=>a.id===id);
 const mode=A?.cost&&!timeout?treatMode(b):null,sure=mode==='sure',ask=mode==='ask';
 const right=MOODS[m.mood].approach===id&&!sure&&!ask;
 // The notice says what was spent (scorer A at 94a31cc6), and the fight's 🐠 chip pops it.
 let paid='';
 if(mode==='read'||mode==='sure'){const price=treatPrice(b);window.State.S.fish-=price;b.game?.refreshHUD?.();fishPop(b,-price);
  paid=' · 🐠−'+price;}   // hard bar B: the 🐠 chip pops the count; the notice stays short
 const second=b.befriendPick.second,stake=second&&stakes(b);
 if(mode==='none')return;
 closePick(b);
 if(stake&&!timeout&&!right&&!sure){
  // Second miss: it runs off into the grass. Costs time, not the cat: it comes back at the same bush next visit.
  if(graceLeft()){window.State.S.vipRunGrace=1;window.State.save?.();b._vipGraced=true;}
  else{
  b.vipRunaway=true;   // game.js endBattle says it once (toast + the runaway result card)
  window.arcadeMetric?.('vip_befriend_choice',{mood:m.mood,approach:id,right:false});
  b.finish?.(false);return;
  }
 }
 const graced=!!b._vipGraced;
 if(timeout||right||(second&&!stake)||sure||ask||graced){
  // r9 (review of r8): the pick acts on 「Mood changed」; a line still inside its reading time ends when read, not now.
  document.querySelectorAll?.('#toasts .toast')?.forEach?.(t=>{if(/心情变了|Mood changed/.test(t.textContent)){if((t._minEnd||0)>performance.now())t._acted=true;else t.remove();}});
  const isRight=!timeout&&right&&!second,scared=m.mood==='shy'&&!!m.ultShy;
  // Fish comes in only from reading (cb-8 line 3): a right free read +2 (an S adds +1 at grading). A cat your
  // Ultimate scared pays no read fish and no S (director, rev 120).
  const readFish=isRight&&!A?.cost&&!scared?2:0;
  b.befriendResult={approach:timeout?null:id,mood:m.mood,start:m.start,right:isRight,sure,askAlong:ask,readFish,scared,lesson:!!m.pinned,
   timeout,firstTry:!second,changes:m.changes,tries:(b._befriendTries||[]).length+1};
  if(readFish&&!b.masteryChallenge)fishPop(b,readFish);
  const E=en();
  b.game?.toast?.((isRight&&scared?(E?'Comes along, still scared of the Ultimate: no S.':'它跟你走了，但还被必杀吓着：这次拿不到 S。')
   :isRight?(E?'Perfect! It trusts you completely.':'完美！它完全信任你了。')+(readFish&&!b.masteryChallenge?' · 🐠+2':'')
   :sure?(E?'Sure thing: it comes along. No S for a paid pick.':'一定成功：它跟你走了。花鱼干交的朋友没有 S。')
   :ask?(E?'It comes along free: no S, no coins.':'它答应跟你走了：免费，但没有 S，也没有金币。')
   :graced?(E?'It comes along: forgiven this once. Next time two misses and it runs.':'它跟你走了：这次原谅你。下次连错两次它就跑。')
   :(E?'It comes along, a little unsure.':'它跟你走了，还有点犹豫。'))+paid);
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
 // A tried approach stays shut unless the mood has since moved to it (a dodge after a wrong Play → Playful).
const m=b.vipMood,M=MOODS[m.mood],E=en(),p=b.befriendPick,tried=b._befriendTries||[];
 p.mood=m.mood;
 const ic=n=>window.CBIcons?.html?.(n,'')||'',coarse=matchMedia('(pointer:coarse)').matches,mode=treatMode(b),price=treatPrice(b);
 const box=document.createElement('div');box.id='cb-befriend';box.setAttribute('role','dialog');
 box.setAttribute('aria-label',E?'How will you befriend it?':'你要怎样和它交朋友？');
 // Encounter 1 lights only the matching approach and says why (cb-8 line 6); later cards leave the read to the player.
 // Rule J2 (director 22:07Z cond. 1): fight 1 still teaches the read, but lights the mood bubble (the source of the
 // answer), never a card; every card wears its mood's color, so 「同色」 is true on every card.
 const lesson=firstLesson(b)&&!p.second,lit=null;
 const colorOf=id=>Object.values(MOODS).find(x=>x.approach===id)?.color||'#ccc';
 const stake=p.second&&stakes(b);
 const scaredNow=m.mood==='shy'&&!!m.ultShy&&!stake;
 const justChanged=!b.masteryChallenge&&!p.second&&!lesson&&mode==='sure'&&m.changes>0&&b.t-(m.changedAt||0)<8;
 const hint=lesson?(E?'Read its mood, pick the same color':'看它的心情，选同色的卡')
  :stake?(E?M.hintEn:M.hintZh)
  :p.second?(E?'Second try: any pick befriends it':'第二次：怎么选都能交到'):(E?M.hintEn:M.hintZh);   // hard bar B: <= 20 Han
 // Encounter 3 brings in the price (cb-8 line 6): one coach line, only when the player can pay it.
 // The stake is said before the choice (director, day5 P1 condition 1).
 const coach=stake&&graceLeft()?'<p class="cbb-coach cbb-stake">'+(E?'Miss again? It forgives you this once; next time it runs':'再错也没事：这次它原谅你，以后再错就跑')+'</p>'
  :stake?'<p class="cbb-coach cbb-stake">'+(mode==='none'?(E?'Miss again and it runs · no fish: read its mood':'再错一次它就跑了 · 小鱼干不够：读准心情')
   :(E?'Miss again and it runs · 🐠1 is sure':'再错一次它就跑了 · 🐠1 一定成功'))+'</p>'
  :scaredNow?'<p class="cbb-coach cbb-scared">'+(E?'Scared by your Ultimate · Soothe befriends it, but no S':'被必杀吓到了 · 安抚能收服，但拿不到 S')+'</p>'
  // Right after a mood change the sure Treat is said and pulses (director day5b item 1; en 033/050: Shy after an
  // Ultimate). On a first card a miss does not run, so the stake words stay on the second card.
  :justChanged?'<p class="cbb-coach cbb-stake">'+(E?'Mood just changed · not sure? 🐠1 is sure':'心情刚变了 · 看不准就 🐠1 一定成功')+'</p>'
  :!b.masteryChallenge&&!p.second&&catches()===3&&fishNow()>=1
  ?'<p class="cbb-coach">'+(E?'Not sure? 🐠1 always works':'看不准？花 🐠1 一定成功')+'</p>':'';
 const chip=a=>{
  if(!a.cost)return coarse?(E?'free':'免费'):(E?'free · key ':'免费 · 按键 ')+a.key;
  // Supervisor item 5: no S word on the Treat alone, or the chip names the answer on a Hungry card.
  if(mode==='read')return '🐠1';
  if(mode==='sure')return E?'🐠1 · sure':'🐠1 · 一定成';
  if(mode==='ask')return E?'free · no S':'免费 · 无 S';
  if(mode==='none')return E?'🐠1 · no fish':'🐠1 · 鱼不够';
  return E?'free':'免费';
 };
 const label=a=>a.cost&&mode==='ask'?(E?'Ask it along':'求它跟你走'):(E?a.en:a.zh);
 box.innerHTML='<div class="cbb-card"><div class="cbb-mood'+(lesson?' is-lit':'')+'" style="--mood:'+M.color+'">'+ic('mood-'+m.mood)+
  '<b>'+(E?'Mood: ':'心情：')+(E?M.en:M.zh)+'</b></div><p class="cbb-title">'+(E?'How will you befriend it?':'怎样和它交朋友？')+
  // Hard bar B (day7): one line under the title, the coach line when there is one, else the hint.
  '</p>'+(coach||'<p class="cbb-hint'+(lesson?' cbb-lesson':'')+'">'+hint+'</p>')+'<div class="cbb-row">'+APPROACHES.map(a=>{
   const off=(tried.includes(a.id)&&a.id!==M.approach)||(a.cost&&mode==='none'),cls=lit?(a.id===lit?'is-lit':'is-dim'):(a.cost&&(stake||(justChanged&&!scaredNow))&&mode!=='none'?'is-pulse':'');
   return '<button type="button" data-approach="'+a.id+'" style="--mood:'+colorOf(a.id)+'"'+(cls?' class="'+cls+'"':'')+(off?' disabled':'')+'>'+ic(a.icon)+'<span>'+label(a)+
    '</span><small class="cbb-price">'+chip(a)+'</small></button>';}).join('')+
  // Hard bar B (day7, barb probe on be8bef062: 6-9 texts on the card): the reward footer and the untimed note are gone;
  // the result notice says what the pick gave.
  '</div></div>';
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
// 🐠 N in the fight (cb-8 line 1): a chip under the spirit bar, over neither cat, that pops what a pick spends or earns.
// From encounter 4 one line says how the fight steers the mood (cb-8 line 4; rules above: a dodge → Playful,
// a big Ultimate finish → Shy). It sits in the top bar, so it never covers a cat; at 340 px and below it is icons.
function fishChip(b){
 const bar=document.querySelector?.('#battle-ui .battle-topbar');if(!bar)return;
 let chip=document.getElementById('battle-fish');
 if(!chip){chip=document.createElement('div');chip.id='battle-fish';chip.setAttribute('role','status');
  chip.innerHTML='<span class="bf-ico" aria-hidden="true">🐠</span><b class="bf-n"></b>';bar.appendChild(chip);}
 // The first time the chip shows, it names the fish trade in plain words (director day5b item 1).
 const S=window.State?.S;
 // Not during the guided first fight (director rev 153: one line at a time); it shows in the next fight.
 // C RETURN be8bef06 item 3 (D5): this floating tip sat cut off under the Resonance panel at 390. The fish trade is now
 // said on fight 4's card (catchCount 3) (「看不准？花 🐠1 一定成功」), where fish is spent, so the HUD tip no longer shows.
 if(false&&S&&!S.cbFishTipSeen&&!b.masteryChallenge&&!b.coach&&catches()>=1){S.cbFishTipSeen=true;window.State.save?.();
  const tip=document.createElement('span');tip.className='bf-tip';
  // Rule H2: true for every pick (a Hungry cat's Treat is a right read but costs 🐠1 and pays no +2).
  // Rule H2: no exact number here (a scared or second-try read pays 0; early Treats are free); the price is on each button.
  tip.textContent=en()?'Fish: a sharp read earns some · a Treat spends it (price on the button)':'小鱼干：读准心情能多拿 · 喂鱼会花掉（价格看按钮）';chip.appendChild(tip);
  if(window.Game?.holdLine)window.Game.holdLine(tip,tip.textContent,{minMs:6000});else setTimeout(()=>tip.remove(),6300);}   // r18: through holdLine, max(6 s, reading time + 0.3 s), visible time only
 const n=fishNow()+(b.befriendResult&&!b.masteryChallenge?b.befriendResult.readFish||0:0),E=en();
 if(chip.dataset.n!==String(n)||chip.dataset.lang!==String(E)){chip.dataset.n=String(n);chip.dataset.lang=String(E);
  chip.querySelector('.bf-n').textContent=String(n);chip.setAttribute('aria-label',(E?'Fish: ':'小鱼干：')+n);}
 let steer=document.getElementById('battle-steer');
 // Rule J2: in fight 1 the same slot carries the S line (≤ 8 words); the steer line comes from encounter 4.
 const sGoal=false;   // hard bar A/B (C RETURN be8bef06: 「S：读对它，不用必杀」 read as cryptic): fight 1 teaches only attacking
 // r12 (slot scan zh 390: the steer came back after the pick and the fight ended 1.43 s later): once a pick has
 // befriended it (the capture and the result follow), the steer does not come back.
 const want=(catches()>=3||sGoal)&&!b.masteryChallenge&&!b.done&&!b.befriendResult&&!b.captureSeq,stuck=!!b.vipMood?.ultShy;
 // C RETURN f54b8d76 item 2 (DIFFICULTY rev 2 row 4): fight 4 (catches 3) teaches the mood read only; the
 // Ultimate-finish 🙈 rule joins the line from fight 5 (catches 4).
 const moodOnly=catches()===3,key=String(E)+(stuck?'s':'')+(sGoal?'j':'')+(moodOnly?'m':'');
 // Human pace (PA 12-25, scorer B at cfb481ccf: the line left after 0.29-1.04 s): once shown, the steer line stays at
 // least its reading time before it is swapped or hidden.
 const steerNow=typeof performance!=='undefined'?performance.now():Date.now(),steerText=s=>s?.querySelector?.('.bs-full')?.textContent||s?.textContent||'',steerNeed=s=>(window.Game?.readMs?.(steerText(s))||2500)+300,steerRead=!!steer&&!steer.hidden&&steer._battle===b&&(steer._readShown||0)<steerNeed(steer);   // r9: on-screen time with the tab visible, not wall time; r17: + the 0.3 s holdLine margin   // the words line, not the icon line (review: its 满 made en 7 s)
 if(want&&(!steer||steer.dataset.lang!==key)&&!steerRead&&!b.befriendPick){   // r9 review: no new steer over the befriend card
  steer?.remove();steer=document.createElement('div');steer.id='battle-steer';steer.dataset.lang=key;steer._readShown=0;steer._readLast=steerNow;steer._battle=b;
  const ic=n=>window.CBIcons?.html?.(n,'')||'';
  // The 🙈 is the shy mood icon, the same one the pips use (an emoji font may lack 🙈).
  const shy='<span class="bs-shy">'+ic('mood-shy')+'</span>';
  steer.innerHTML='<span class="bs-full">'+(E?'Close dodge → Playful · Ult finish +1 '+shy+' · full = Shy':'险险躲开 → 想玩 · 必杀收尾 +1 '+shy+' · 满了就害羞')+'</span>'+
   '<span class="bs-icons" aria-hidden="true">💨→'+ic('mood-playful')+' · ✦+1'+shy+' 满→'+ic('mood-shy')+'</span>';
  steer.setAttribute('aria-label',E?'Dodge a hit at the last moment to make it Playful; each Ultimate finish fills one 🙈 slot, and when they are full it turns Shy':'在攻击打到前险险躲开，它会想玩；每次必杀收尾填一格 🙈，填满就害羞');
  if(moodOnly){steer.innerHTML='<span class="bs-full">'+(E?'Close dodge → Playful':'险险躲开 → 想玩')+'</span>'+
    '<span class="bs-icons" aria-hidden="true">💨→'+ic('mood-playful')+'</span>';
   steer.setAttribute('aria-label',E?'Dodge a hit at the last moment to make it Playful':'在攻击打到前险险躲开，它会想玩');}
  // Ult-Shy is sticky for the encounter (rev 148 item 4): say so instead of the dodge steer.
  if(stuck){steer.innerHTML='<span class="bs-full">'+(E?'Scared by your Ultimate: it stays Shy this fight · Soothe befriends it, no S':'被必杀吓到了：这场它会一直害羞 · 安抚能收服，拿不到 S')+'</span>';
   steer.setAttribute('aria-label',E?'Your Ultimate scared it: it stays Shy for this fight; Soothe still befriends it, but there is no S':'被必杀吓到了：这场它会一直害羞；安抚还能收服，但拿不到 S');}
  if(sGoal){steer.innerHTML='<span class="bs-full bs-sgoal">'+(E?'S: read it right, no Ult':'S：读对它，不用必杀')+'</span>';
   steer.setAttribute('aria-label',E?'For an S: read its mood right and do not finish with the Ultimate':'想拿 S：读对它的心情，不用必杀收尾');}
  bar.appendChild(steer);
 }
 if(steer){const hide=!want&&!steerRead;if(steer.hidden&&!hide)steer._readShown=0;steer.hidden=hide;}
 // Scorer B at aa40dfaba (the steer left after 0.06-2.37 s in auto fights): a battle notice used to hide it at once
 // (style.css: a notice takes the steer line's place). Now the steer keeps its reading time first (.bs-reading: a notice
 // waits, a ⚠️ shows beside it), and a steer that comes back after a notice or the befriend card covered it starts a
 // new reading time. While battle notices still wait in the queue it stays covered (.bs-covered), so a waiting notice
 // is not held up again by a steer that has already been read.
 if(steer){const need=steerNeed(steer),dt=Math.min(100,steerNow-(steer._readLast??steerNow));   // r19: as holdLine, at most 100 ms per step
 steer._readLast=steerNow;
  // r9 (PA ruling 12-25): a steer line still being read is never covered (not by a notice, not by the befriend card);
  // once read it gives way, and when it comes back it starts a new reading time.
  const queued=(b.game?._toastQ||[]).some(x=>x&&x.battle),live=!steer.hidden&&(steer._readShown||0)<need;
  const covered=!steer.hidden&&!live&&(!!document.querySelector?.('#cb-befriend')||queued||!!document.querySelector?.('#toasts .toast-battle'));
  steer.classList?.toggle?.('bs-covered',covered);
  if(steer._covered&&!covered&&!steer.hidden)steer._readShown=0;
  steer._covered=covered;
  if(!steer.hidden&&!covered&&!(typeof document!=='undefined'&&document.hidden)&&(window.Game?.lineVisible?.(steer)??true))steer._readShown=(steer._readShown||0)+dt;
  const reading=!steer.hidden&&!covered&&(steer._readShown||0)<need;
  steer.classList?.toggle?.('bs-reading',reading);steer.classList?.toggle?.('cb-live',reading);steer._readEnd=reading?steerNow+need-(steer._readShown||0):0;}
 layoutHud(b,bar,chip,steer);
}
// Both sit in the free space of the top HUD (fit probe at 390: the party cards, the Ultimate meter and the Duo panel
// take the corners): the chip right of the party cards if it fits, the steer line one row below the lowest HUD box.
function layoutHud(b,bar,chip,steer){
 const now=performance.now();if(b._hudLaidAt&&now-b._hudLaidAt<300)return;b._hudLaidAt=now;
 const R=id=>{const el=document.getElementById(id);if(!el||el.hidden||!el.getClientRects().length)return null;return el.getBoundingClientRect();};
 const br=bar.getBoundingClientRect(),rail=R('battle-squad-rail'),ult=R('ult-wrap'),duo=R('duo-burst');
 const leftEdge=(rail?rail.right:br.left)+6,rightEdge=ult?ult.left-6:br.right;
 let low=Math.max(br.bottom,rail?.bottom||0,ult?.bottom||0,duo?.bottom||0);
 if(rightEdge-leftEdge>=chip.offsetWidth){chip.style.left=(leftEdge-br.left)+'px';chip.style.top=(Math.max(br.bottom,(ult?.top||br.bottom))+4-br.top)+'px';}
 else{chip.style.left='2px';chip.style.top=(low+4-br.top)+'px';low+=48;}
 if(steer)steer.style.top=(low+4-br.top)+'px';
 // See-through while a cat is under either, like the wild cat's card over your cats.
 const cr=document.querySelector('#stage canvas')?.getBoundingClientRect?.();
 for(const el of [chip,steer]){if(!el||!cr)continue;const r=el.getBoundingClientRect();
  el.classList.toggle('is-under',[...(b.team||[]),...(b.enemies||[])].some(f=>f.alive&&f.x+cr.left>r.left-30&&f.x+cr.left<r.right+30&&f.y+cr.top-60<r.bottom&&f.y+cr.top+10>r.top));}
}
function fishPop(b,n){
 fishChip(b);const chip=document.getElementById('battle-fish');if(!chip)return;
 const pop=document.createElement('span');pop.className='bf-pop '+(n>0?'is-gain':'is-spend');pop.textContent=(n>0?'+':'−')+Math.abs(n);
 chip.appendChild(pop);chip.classList.remove('is-pop');void chip.offsetWidth;chip.classList.add('is-pop');
 setTimeout(()=>pop.remove(),1400);
}
// Mood badge over the wild cat.
const draw=P.draw;
P.draw=function(ctx){
 const r=draw.call(this,ctx);
 const m=this.vipMood;if(!m||this.done||this.duoCinematic)return r;
 const e=(this.enemies||[]).find(x=>x.alive)||this._lastDropped;if(!e)return r;
 const im=window.CBIcons?.named?.['mood-'+m.mood];if(!im?.complete)return r;
 // Sits beside the name card where the card actually landed (it can slide beside a HUD box), never on the card, the
 // HUD boxes or off screen (scorer A at 817b7664 en 035-038: 「Hungry」 over the Snowball card under the Duo panel).
 const M=MOODS[m.mood],pop=1+.35*Math.max(0,m.flash-.8)/.4,s=24*pop;
 const tag=e._tagAt&&this.t-e._tagAt[2]<.2?e._tagAt:[e.x,e.y-78],W=ctx.canvas.clientWidth||this.W||390;
 const boxes=this._tagHud?.boxes||[],clear=(bx,by)=>bx-30>=0&&bx+30<=W&&!boxes.some(([l,t,r,b])=>bx+30>l&&bx-30<r&&by+44>t&&by-20<b);
 let x=tag[0]+76,y=tag[1]+20;
 if(!clear(x,y)){if(clear(tag[0]-76,y))x=tag[0]-76;else{x=Math.max(30,Math.min(W-30,tag[0]));y=tag[1]-23-46;if(!clear(x,y))y=tag[1]+29+22;}}
 ctx.save();ctx.globalAlpha=.96;ctx.fillStyle='#fffaf0e6';ctx.strokeStyle=M.color;ctx.lineWidth=2.5;
 ctx.beginPath();ctx.arc(x,y,s*.72,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.drawImage(im,x-s/2,y-s/2,s,s);
 ctx.font='800 11px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#fffaf0';ctx.fillStyle='#5b4636';
 const label=en()?M.en:M.zh;ctx.strokeText(label,x,y+s*.72+12);ctx.fillText(label,x,y+s*.72+12);
 // The nerve is visible from t = 0 (director 16:34Z): 🙈 and one empty slot per point of nerve, one filled per big
 // burst, so the player can count how many Ultimate finishes turn this cat Shy before spending one.
 if(!m.pinned&&m.nerve){
  m.pipFlash=Math.max(0,(m.pipFlash||0)-1/60);
  const filled=m.mood==='shy'?m.nerve:(m.shyPips||0),py=y+s*.72+25,gap=11,w=14+m.nerve*gap,x0=x-w/2+16;
  const shyIm=window.CBIcons?.named?.['mood-shy'];if(shyIm?.complete)ctx.drawImage(shyIm,x-w/2-1,py-7,14,14);
  for(let i=0;i<m.nerve;i++){ctx.beginPath();ctx.arc(x0+i*gap,py,4+(i===filled-1?m.pipFlash*2:0),0,Math.PI*2);
   ctx.fillStyle=i<filled?MOODS.shy.color:'#fffaf0';ctx.strokeStyle='#5b4636';ctx.lineWidth=1.5;ctx.fill();ctx.stroke();}
 }
 ctx.restore();return r;
};
// The wrong-pick hop is a real breather: no hit lands during it (statuses were cleared at the revive).
const hurt=P.hurtEnemy;
if(hurt)P.hurtEnemy=function(e){if(e&&e._befriendHopUntil>this.t)return;return hurt.apply(this,arguments);};
// The dialog is built per language, so a language switch rebuilds an open one.
window.addEventListener('morrowwish-language-change',()=>setTimeout(()=>{const b=window.__game?.battle;if(b?.befriendPick)renderPick(b);},0));
const finish=P.finish;
P.finish=function(win){closePick(this);for(const id of ['battle-spirit-label','battle-poise-label'])document.getElementById?.(id)?.removeAttribute?.('data-gloss');return finish.call(this,win);};
// Grading and rewards in Game.
const G=window.Game?.prototype;
if(G){
 const grade=G.gradeBattle;
 G.gradeBattle=function(b){
  const out=grade.call(this,b),res=b?.befriendResult||null;out.befriend=res;
  // Rule J2: fight 1's mood is pinned (no pip), but its S still needs no Ultimate finish, as its prep card and HUD say.
  if(out.grade==='S'&&(!res?.right||res?.scared||b?._ultKO)){out.grade='A';out.bonusCoins=24;out.befriendCapped=true;}
  if(b?._ultKO)out.ultKO=true;
  if(res&&b.masteryChallenge)res.practice=true;
  // Befriend fish comes only from reading (cb-8 line 3): the grade table's fish column goes. A right free read
  // +2, an S +1 more; a sure Treat and ask-along +0, and ask-along pays no coins either.
  if(res&&!res.practice){out.bonusFish=(res.readFish||0)+(out.grade==='S'?1:0);out.readFish=res.readFish||0;if(res.askAlong)out.bonusCoins=0;}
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
  :r.askAlong?(E?'Befriended: it came along for free. No S and no coins; a free read pays fish':'交友：它免费跟你走了。没有 S 和金币；免费读对能赚小鱼干')
  :r.sure?(E?'Befriended for sure with 1 fish. No S for a paid pick; '+M.en+' cats want '+APPROACHES.find(a=>a.id===M.approach).en:
   '交友：花 1 条小鱼干一定成功。花鱼干没有 S；'+M.zh+'的猫想要「'+APPROACHES.find(a=>a.id===M.approach).zh+'」')
  :r.right?(E?'Befriended: '+M.en+' cat × '+how+'. Perfect read! +12 coins, +15 bond'+(r.readFish?', +2 fish':''):'交友：'+M.zh+'的猫 × '+how+'，读懂它了！金币 +12、默契 +15'+(r.readFish?'、小鱼干 +2':''))
  :(E?'Befriended: '+M.en+' cat × '+how+'. '+M.en+' cats want '+APPROACHES.find(a=>a.id===M.approach).en+'; S needs the right read':
   '交友：'+M.zh+'的猫 × '+how+'。'+M.zh+'的猫想要「'+APPROACHES.find(a=>a.id===M.approach).zh+'」；选对才能拿 S');
 // Rule J2/J4 (director 22:03Z/22:07Z): fight 1 says why an Ultimate KO lost the S, and what gets harder next.
 const ko=perf.ultKO&&r.right&&r.firstTry!==false?(E?' · Ultimate finish: no S':' · 用必杀收尾：没有 S'):'';
 return '<small class="grade-explain cbb-result'+(r.right?' right':'')+'">'+text+ko+'</small>';
}
// Rule J4: printed by ui.js above the collapsed first-capture details, so it is always visible.
function nextLine(perf,E){const r=perf?.befriend;if(!r||!r.lesson||r.practice)return '';
 return '<p class="center cbb-next">'+(E?'Later: moods change; miss twice and it runs':'之后：心情会变，连错两次它就跑')+'</p>';
}
window.CBBefriend={MOODS,APPROACHES,temperament,startMood,nerveOf,PICK_SECONDS,choose,resultLine,nextLine,treatMode,treatPrice};
})();
