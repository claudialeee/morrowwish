// VIP Starbell RPG-CORE (starbell-4): Gran's request pulls the player into wild fights 2 and 3 in Windchime's square.
// story-1 (FUN-CHECK, DIFFICULTY rows 2-4): one new thing per fight. Fight 2 (the first wild win after the guided guardian)
// teaches Skill 1 only and cannot be lost; its Ultimate button stays hidden. Round 11: there the claw is pressed by hand, and the Skill 1 interrupt opens
// the stun window fight 1 taught to claw. Fight 3 adds the Ultimate only (round 10; the finish pick opens once, in the next harbor wild fight) and is the first
// fight that can be lost: a loss names what to try and offers a one-tap gentler retry; nothing earned is taken away
// (XP, shards and talents are only ever added). Winning fight 3 opens slot 2, taught once in the next wild fight.
// Pure helpers are exported for tests; install() hooks the game only in the browser.
const tr=pair=>globalThis.MorrowwishI18n?.get?.()==="zh"?pair[0]:pair[1];
export const GRAN=Object.freeze({
 // The contradiction: she forgets her way home, yet knows the sound of your little bell (done line).
 /* story-1 (director 07:46Z rulings c, d): Gran is met on screen on Skye's card, with one line; her doorbell part is a clapper, never a second tongue */
 meet:["回家的路我想不起来了……广场上的野猫还叼走了我家门铃的铃锤。门铃不响，我认不出哪扇门是我家的。","I can't remember my way home… and the square's wild cats took the clapper from my doorbell. Without its ring, I can't tell which door is mine."],/* story build: the tassel became the doorbell clapper (final text), so E-02's new clapper and "the doorbell rings again" pay it off */
 goal:n=>["去广场打赢野猫，帮阿婆拿回铃锤（"+n+"/2）","Beat the wild cats in the square to get Gran's clapper back ("+n+"/2)"],
 done:["铃锤拿回来了，可已经被雾啃坏了一半。阿婆摸着铃锤，侧耳听你的小铃：「这声音……我听过。很久以前，有只猫天天摇着这样一只小铃，从我家门口过。」","You got the clapper back, but the mist has gnawed half of it away. Gran runs a paw over it and listens to your little bell: \"That sound… I know it. Long ago, a cat went past my door every day ringing a little bell just like that.\""]
});
export const SLOT2=Object.freeze({lesson:n=>["新按钮「"+n+"」：点一下试试它","New button "+n+": tap it once to try it"],toast:n=>["新技能槽：技能二「"+n+"」已解锁！","Second skill slot unlocked: "+n+"!"],did:n=>["这一战你多了一招：技能二「"+n+"」。","This fight gave you a second skill: "+n+"."]});
/* starbell-9c fix 5: Skill 1 is first taught in the first wild fight, _vipWild=2 (fight 1 teaches only the dodge and the claw counter). */
export const SKILL1=Object.freeze({lesson:(n,c)=>["发光时点「"+n+"」打断，晕住时点「"+c+"」","Tap "+n+" when it glows, "+c+" while it is stunned"],/* story-1 round 11 (director 09:2xZ): the interrupt opens the stun window fight 1 taught to claw *//* story-1 (supervisor r3 #2; FUN-CHECK r4): the lesson names the skill's job, at most 12 Han characters with a 4-character name */
 did:n=>n>0?["你用新招式打断了它 "+n+" 次！","Your new move interrupted it "+n+" time"+(n>1?"s":"")+"!"]:["下次它发光时放招，就能打断它","Next time it glows, cast to interrupt it"]});
export const RISK=Object.freeze(["这一场会输的：它发光后会扑过来，先闪避再反击。","This one can be lost: when it glows it lunges. Dodge, then counter."]);
export const LOSS=Object.freeze({
 tip:["试试这样：它发光的那一下先点「闪避」，躲开再连按攻击。","Try this: the moment it glows, tap Dodge first, then attack while it recovers."],
 kept:["经验、铃纹和碎片都留着，一样也没少。","Your XP, Bell Talents and shards are all kept."],
 retry:["温和重试（野猫弱一点）","Gentler retry (a weaker wild cat)"],
 // rule H1 (playbook rev 4 C6): the loss names what the player did and the rule, in one line
 causeLunge:(n,p)=>["输的原因：被发光扑击扑中 "+n+" 次，共掉 "+p+"% 血。它发光时点「闪避」就不掉血。","Why you lost: the glowing lunge hit you "+n+" time"+(n>1?"s":"")+", "+p+"% HP in all. Tap Dodge when it glows and it does no damage."],
 causeChip:e=>["输的原因：普通攻击把血打光了"+(e!=null?"（进场时 "+e+"% 血）":"")+"。在阿婆的长椅歇一下，能多带血进场。","Why you lost: plain hits wore your HP down"+(e!=null?" (you came in at "+e+"%)":"")+". Rest on Gran's bench to start with more HP."]
});
const rpg=S=>{if(!S.vipRpg||typeof S.vipRpg!=="object")S.vipRpg={v:1};return S.vipRpg;};
// Which loop fight this would be: 2 or 3, or 0 when the loop is not running.
// The first two wild wins after the guided guardian win are fights 2 and 3, whenever the player takes them (the main quest never waits on them).
export function loopIndex(S){const R=S?.vipRpg;if(!R?.firstWin)return 0;const n=R.wild|0;return n>=2?0:2+n;}
// A plain wild-cat fight: not a guardian, story, trial, finale or ruins battle.
export const isWild=b=>!!b&&!b.libraryEncounter&&!b.storyEncounter&&!b.resonanceFinale&&!b.guardianTrial&&!b.postgameRuins&&!b.masteryChallenge&&!b.coach;
// The skill slot 2 would hold at Lv.3, granted early by fight 2 (never replaces a learned skill).
export function slot2Skill(cat,Skills){
 if(!cat||!Skills?.learnableSkills||!Skills?.skillById)return null;const lo=cat.loadout||[];if(lo[2])return Skills.skillById(lo[2]);
 const pool=(Skills.learnableSkills({...cat,level:Math.max(3,cat.level|0)})||[]).map(s=>s?.id||s).filter(id=>id&&!lo.includes(id));
 return pool.length?Skills.skillById(pool[0]):null;
}
export const GENTLE=Object.freeze({hp:.75,dmg:.7});
export const W1=Object.freeze({hp:.6});

function install(win){
 const G=win.Game?.prototype,BP=win.Battle?.CaptureBattle?.prototype,doc=win.document;if(!G||!BP||G.__sbWildLoop)return;G.__sbWildLoop=true;
 const save=()=>{try{win.State?.save?.();}catch{}};const S=()=>win.State?.S;
 const name=sk=>{const n=sk?.name;return Array.isArray(n)?tr(n):(win.CatBondI18n?.translate?.(n)||n||"");};
 /* VIP human pace (ACCEPTANCE P1, A3): the wild-fight-3 warning teaches a plan, so it is read before the fight runs. The fight
    (enemies, the lunge clock) holds until its reading time has passed or the player taps Continue (after 0.5 s). */
 const riskHold=b=>{const ui=doc.getElementById("battle-ui"),P=win.SBPace;if(!ui||!P?.rt){b.game?.toast?.({zh:RISK[0],en:RISK[1]});return;}
  const ms=P.rt({zh:RISK[0],en:RISK[1]}),key="sb-risk";b._sbTextHold=true;doc.getElementById("sb-risk")?.remove();
  const d=doc.createElement("div");d.id="sb-risk";d.setAttribute("role","status");d.style.cssText="position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:9;width:max-content;max-width:calc(100% - 40px);box-sizing:border-box;padding:10px 16px;border-radius:14px;background:#2b2116ee;color:#fff4cf;font:800 16px/1.4 var(--cb-font-body);text-align:center;cursor:pointer";
  const t=doc.createElement("p");t.style.margin="0 0 8px";t.textContent=tr(RISK);const c=doc.createElement("button");c.type="button";c.className="btn gold";c.textContent=tr(["继续","Continue"]);d.append(t,c);ui.append(d);
  /* human pace v2 C1/C4: this is the rule for the coming fight, so it stays (and the fight holds) until the player taps it; a tap anywhere on the card goes on, after 0.5 s. It holds the one text slot until then. */
  P.mark(key);const end=()=>{win.clearInterval(keep);if(!b._sbTextHold)return;b._sbTextHold=false;d.remove();P.release?.("risk");};/* review: the slot is re-claimed every 0.5 s only while this card is on screen in this fight, so a flee or a new fight frees it within a second */const keep=win.setInterval(()=>{if(!d.isConnected||b.game?.battle!==b||b.over||b.done){win.clearInterval(keep);b._sbTextHold=false;d.remove();P.release?.("risk");return;}P.claim?.("risk",1000);},500);P.claim?.("risk",1000);
  d.addEventListener("click",()=>{if(!P.ready(key))return;end();});};
 const start=G.startBattle;
 // Story, guardian, trial, finale, ruins and mastery fights are told apart by their start options too: most callers
 // tag the battle only after startBattle returns, so the wild setup also waits one microtask and checks again.
 const storyOpts=o=>!!o&&!!(o.storyEncounter||o.storyBoss||o.libraryEncounter||o.masteryChallenge||o.guardianTrial||o.resonanceFinale||o.postgameRuins);
 G.startBattle=function(team,species,opts={},...rest){
  const gentle=!!win.__sbGentleRetry;win.__sbGentleRetry=false;
  const ret=this._returnScene,theme=this._battleTheme;
  const r=start.call(this,team,species,opts,...rest);const b=this.battle,s=S();{const u0=doc.getElementById("battle-ui");u0?.removeAttribute("data-sb-wild");u0?.classList.remove("sb-fp-open");doc.getElementById("mv-basic")?.classList.remove("sb-claw-pulse");doc.documentElement?.removeAttribute?.("data-sb-fight-curtain");doc.getElementById("sb-w1-chimes")?.remove();doc.getElementById("sb-risk")?.remove();doc.getElementById("sb-fp-label")?.remove();}if(!b||!s||storyOpts(opts)||!isWild(b)){/* story-1 (supervisor r3 #5): once open, slot 2 is in every fight (rematch, guardians, trials), not only wild ones */if(b&&s&&rpg(s).slot2){const g0=this;win.queueMicrotask(()=>{if(g0.battle===b&&!b.done)grantSlot2(g0,b,s);});}return r;}
  const g=this;
  win.queueMicrotask(()=>{
   if(g.battle!==b||b.done||!isWild(b))return;
   // Only wild cats in Windchime (the square) count toward Gran's tassel.
   const region=g._battleTheme?.region||theme?.region;
   g.__sbLastWild={args:[team,species,opts],ret,theme};
   // Review r5 #6: slot 2 belongs to the player's own cat (the protagonist), not whichever cat leads.
   const lead=b.me?.(),me=lead?.cat?.protagonist?lead:((b.team||[]).find(f=>f?.cat?.protagonist)||lead);/* review r6 #5: the toast below fires only when the protagonist is the cat on the field */
   // Once the fight-3 win has opened slot 2, every later fight keeps it until the cat learns its own.
   grantSlot2(g,b,s);
   const n=region==="harbor"?loopIndex(s):0;b._vipWild=n;/* story-1 round 10 (director 09:1xZ a): the first harbor wild fight after Gran's two is where the finish pick opens */b._vipPickFight=!n&&region==="harbor"&&!!rpg(s).firstWin&&(rpg(s).wild|0)>=2&&!rpg(s).pickDone;/* supervisor r5 #1: once per save, the win that banks the pick ends it, so 「留下 n 铃音」 is always paid */const ui=doc.getElementById("battle-ui");if(n&&ui)ui.dataset.sbWild=String(n);
   /* story-1: one new thing per fight. Wild fight 2 teaches Skill 1 (the Ultimate button is hidden); wild fight 3 adds the finish pick and losing. */
   if(n===2){b._vipNoLose=true;if(ui&&!doc.getElementById("sb-w1-chimes")){const c=doc.createElement("div");c.id="sb-w1-chimes";c.setAttribute("role","status");c.textContent=tr(["铃音 0","Chimes 0"]);ui.append(c);}/* story-1 (director 09:0xZ b): the live Chimes start at 0; regional-combat w1Hud updates them *//* story-1 (FUN-CHECK r6: "40 s feels long for something this safe") */for(const e of b.enemies||[]){e.maxhp=Math.max(1,Math.round(e.maxhp*W1.hp));e.hp=Math.min(e.hp,e.maxhp);}if(rpg(s).w1Lure===1){rpg(s).w1Lure=2;b._sbLure=true;}/* story-1 round 11: the lure card's opening stun, applied by regional-combat handTick */if(me===lead&&!b._vipSlot2Shown)newSkillLesson(b,"mv-q",SKILL1.lesson(name(me?.qSkill),doc.querySelector("#mv-basic .mv-name")?.textContent?.trim()||tr(["毛球出击","Fluff Attack"])));}
   if(n===2&&me?.qSkill?.id){rpg(s).w1Q=me.qSkill.id;save();}/* starbell-12 */if(n===3){const q=rpg(s).w1Q&&win.Skills?.skillById?.(rpg(s).w1Q);if(me&&q&&me.qSkill?.id!==q.id){me.qSkill=q;g.updateSkillLabels?.();}if(me&&!rpg(s).slot2&&me.eSkill){me.eSkill=null;g.updateSkillLabels?.();}/* slot 2 opens on the W2 win (table row 3), so an auto-slotted skill waits *//* starbell-12 (scorer B item 1): the first capture (Skills.awakenFirstSkill, after W1) auto-slots 棱光束 NEW into slot 2; W2 keeps the Skill 1 taught in W1, so it adds only the Ultimate */riskHold(b);if(me&&!me.eSkill){const sk=slot2Skill(me.cat,win.Skills);if(sk)b._vipSlot2Next=name(sk);}}
   if(gentle)for(const e of b.enemies||[]){e.maxhp=Math.max(1,Math.round(e.maxhp*GENTLE.hp));e.hp=Math.min(e.hp,e.maxhp);e.dmg*=GENTLE.dmg;}
   b._vipGentle=gentle;g.updateSkillLabels?.();
  });
  return r;};
 /* story-1: slot 2 opens on the fight-3 win; the first fight after it (any kind) teaches it once */
 function grantSlot2(g,b,s){const R=rpg(s),lead=b.me?.(),me=lead?.cat?.protagonist?lead:((b.team||[]).find(f=>f?.cat?.protagonist)||lead);if(!R.slot2||!me||me.eSkill&&R.slot2Taught)return;const sk=me.eSkill||slot2Skill(me.cat,win.Skills);if(!sk)return;me.eSkill=sk;/* starbell-12 (supervisor r8 #3): the first capture already put 棱光束 in the loadout's slot 2, so the first fight after W2 still gets the slot-2 lesson */
  if(!R.slot2Taught&&me===lead){R.slot2Taught=1;save();b._vipSlot2=name(sk);b._vipSlot2Shown=true;newSkillLesson(b,"mv-e",SLOT2.lesson(b._vipSlot2));}g.updateSkillLabels?.();}
 /* starbell-8 item 5 (stranger F ad7f921e, B4): the new slot-2 button gets a one-line lesson on its first fight, until it is tapped. */
 const newSkillLesson=(b,id,line)=>{doc.getElementById("sb-new-skill")?.remove();const ui=doc.getElementById("battle-ui"),btn=doc.getElementById(id);if(!ui||!btn)return;
  const d=doc.createElement("div");d.id="sb-new-skill";d.setAttribute("role","status");d.textContent=tr(line);ui.append(d);btn.classList.add("sb-new-pulse");
  const done=()=>{d.remove();btn.classList.remove("sb-new-pulse");btn.removeEventListener("pointerdown",done);};btn.addEventListener("pointerdown",done);b._vipLessonDone=done;};
 const fin=BP.finish;
 BP.finish=function(w,...rest){const first=!this.done,r=fin.call(this,w,...rest);this._vipLessonDone?.();const s=S();
  if(first&&s&&this._vipWild&&isWild(this)){if(w){const R=rpg(s);R.wild=Math.min(2,(R.wild|0)+1);if(this._vipWild===3)R.slot2=1;save();}else if(this._vipWild===3&&!this._voluntaryFlee)lossPending={at:win.performance.now(),hits:this._vipLungeHits|0,pct:this._vipLungeHitPct|0,enter:this._vipEnterPct};}
  return r;};
 // The game's own loss panel gets what to try, what is kept, and a one-tap gentler retry of the same wild cat.
 let lossPending=null;const panel=doc.getElementById("panel");
 if(panel)new win.MutationObserver(()=>{if(!lossPending||!panel.classList.contains("open"))return;if(win.performance.now()-lossPending.at>6000){lossPending=null;return;}
  const card=panel.querySelector(".card");if(!card||card.querySelector(".sb-loss-help"))return;const why=lossPending;lossPending=null;
  const box=doc.createElement("div");box.className="sb-loss-help";box.style.cssText="margin:10px 0;padding:10px;border-radius:12px;background:#fff3d6;border:1px solid #d9b46a;text-align:center";
  const cause=doc.createElement("p");cause.className="sb-loss-cause";cause.style.cssText="margin:0 0 6px;font-weight:700";cause.textContent=tr(why.hits>0?LOSS.causeLunge(why.hits,why.pct):LOSS.causeChip(Number.isFinite(why.enter)?why.enter:null));box.append(cause);const tip=doc.createElement("p");tip.textContent=tr(LOSS.tip);tip.style.margin="0 0 6px";const kept=doc.createElement("p");kept.className="sub";kept.textContent=tr(LOSS.kept);kept.style.margin="0 0 8px";
  const btn=doc.createElement("button");btn.type="button";btn.className="btn gold sb-gentle-retry";btn.textContent=tr(LOSS.retry);btn.style.minHeight="48px";
  btn.onclick=()=>{const g=win.__game,last=g?.__sbLastWild;win.UI?.closeAll?.();if(!g||!last)return;win.setTimeout(()=>{if(g.battle&&!g.battle.done)return;win.__sbGentleRetry=true;g._returnScene=last.ret;g._battleTheme=last.theme;g.startBattle(...last.args);},60);};
  box.append(tip,kept,btn);const h=card.querySelector("h2");(h||card.firstChild)?h.after(box):card.prepend(box);
 }).observe(panel,{attributes:true,attributeFilter:["class"]});
}
const ringBack=search=>{try{return new URLSearchParams(search||"").get("ringback")==="1";}catch{return false;}};
if(typeof window!=="undefined"&&window.document&&!ringBack(window.location.search))install(window);
