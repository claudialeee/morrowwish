// VIP Starbell starbell-9b core loop (director 16:13Z lines 2, 3, 5, 6; audit sb-8 lines 2-7).
// The one resource is Ultimate energy, earned by play. story-1 (FUN-CHECK: one new thing per fight): wild fight 2 has no
// Ultimate (no charge, no button, no text); its dodges fill a hidden meter, banked as floor(energy/25) Chimes (at most 4) on a win. In wild fight 3 the finish is a priced pick: the Ultimate
// for XP x1.5, or finishing by hand and keeping floor(energy/25) Chimes. Round 10/11: that pick now opens once per save, in the first harbor wild
// fight after Gran's two (_vipPickFight, rpg.pickDone); wild fight 3 adds only the Ultimate.
// HP carries from wild fight 2 into wild fight 3 through Gran's bench card (three options), never entering below 40%.
// Pure helpers are exported for tests; install() hooks the game only in the browser.
const tr=pair=>globalThis.MorrowwishI18n?.get?.()==="zh"?pair[0]:pair[1];
export const PICK=Object.freeze({at:.12,slow:.6,idle:6,hold:.1,max:4,per:25,xp:1.5});
export const BANK_MAX=4;
export const keepOf=ult=>Math.max(0,Math.min(BANK_MAX,Math.floor((+ult||0)/PICK.per)));
export const CARRY_FLOOR=.4;
/* starbell-9c item 7 (director 20:13Z): Go now pays +3 Chimes on a win (was +1), so its payoff matches its risk (choice bot: go 179.2 vs rest 179.6). */
export const BENCH=Object.freeze({rest:.3,go:3});
// Director 18:58Z: wild fight 3 is the first fight that can be lost and must feel it (mixed play dips below 60% HP).
/* starbell-9b (director 19:30Z (b), pre-approved): live 390 zh at x1.8 bottomed at 69%, above the <60% bar; the choice bot puts hand, rest and heal at 84-85% W3 at x2.6 / .36 */
/* starbell-9c W3 tune (director 20:47Z order, once): live mixed W3 at 7eb3a6ffc bottomed near 77% median; x4.6 targets a median under 60% */export const W3=Object.freeze({dmg:6,lunge:.5,period:4.5});/* starbell-10c (PA 04:33Z order; lever B step, director ruling not yet received): live lever A at 87c745b8f won W3 100% for every policy (n=39, mixed median low 59%); scaling each run's damage taken by 6/4.6 predicts about 85-90% wins *//* starbell-10 W3 lever A (Addendum W3-next, director 23:28Z): lunge share .36 -> .5 and a 4.5 s W3 lunge period */
// The HP a cat enters wild fight 3 with: carried fraction, then the bench option, never below 40% (audit line 5).
export function enterHp(carry,option){const c=Number.isFinite(+carry)?Math.max(0,Math.min(1,+carry)):1;const v=option==="heal"?1:option==="rest"?Math.min(1,c+BENCH.rest):c;return Math.max(CARRY_FLOOR,v);}
export const TXT=Object.freeze({
 ult:["必杀收尾 · 经验 ×1.5","Ultimate finish · XP ×1.5"],
 /* scorer B 9b fix 2: the button already says Ultimate; the tag is only the price */ultShort:["必杀 +经验","Ult +XP"],/* starbell-10c item 10: worded as the plan row 52 */
 hand:n=>["手动打完 · 留下 "+n+" 铃音","Finish by hand · keep "+n+" Chimes"],
 handShort:n=>["手动收尾 留"+n+"铃音","By hand: keep "+n],
 idle:["选一个：必杀，或手动打完","Pick one: the Ultimate, or finish by hand"],
 kept:n=>["留下 "+n+" 铃音","Kept "+n+" Chimes"],
 xp:["必杀收尾：经验 ×1.5","Ultimate finish: XP ×1.5"],
 benchTitle:["阿婆的长椅 · 下一场可能会输","Gran's bench · the next fight can be lost"],
 benchHp:p=>["你的猫现在 "+p+"% 血","Your cat is at "+p+"% HP"],
 /* rule H2: Rest names the HP it really adds (capped at full HP) */
 /* review r1 #1: "full" only when HP really is full; at the 40% floor Rest adds nothing and says so */
 rest:(g,full)=>g>0?["歇一下 · 免费 +"+g+"% 血","Rest · +"+g+"% HP, free"]:full?["歇一下 · 免费（血已满）","Rest · free (HP already full)"]:["歇一下 · 免费（这次不加血）","Rest · free (adds no HP this time)"],
 heal:["摇铃疗伤 · −1 铃音 · 回满血","Ring to heal · −1 Chime · full HP"],
 go:["直接去 · 赢了多 +"+BENCH.go+" 铃音","Go now · win for +"+BENCH.go+" Chimes"],
 noChime:["（铃音不够）","(not enough Chimes)"],
 /* story-1 round 11 (director 09:2xZ (2)): the costed pick before wild fight 1, made of things already taught (Chimes, the stun) */
 lureTitle:["野猫在广场等你","A wild cat waits in the square"],lureHave:n=>["你有 "+n+" 铃音","You have "+n+" Chime"+(n===1?"":"s")],
 lureGo:["直接打","Just fight"],lure:["摇铃引它 · −1 铃音 · 开打时它先晕 3 秒","Ring to lure it · −1 Chime · it starts stunned 3 s"],
 // rule H3: each bench row names the HP it really starts wild fight 3 with, before the tap
 enter:p=>[" · 你进场 "+p+"% 血"," · you start at "+p+"% HP"]/* first-play round 2: the % is your own cat's HP (Luna keeps her own carry), so it says whose */
});
const rpg=S=>{if(!S.vipRpg||typeof S.vipRpg!=="object")S.vipRpg={v:1};return S.vipRpg;};
// Which loop fight the next harbor wild fight would be (mirrors wild-loop.loopIndex).
const nextLoop=S=>{const R=S?.vipRpg;if(!R?.firstWin)return 0;const n=R.wild|0;return n>=2?0:2+n;};

function install(win){
 const BP=win.Battle?.CaptureBattle?.prototype,doc=win.document;if(!BP||BP.__sbLoopCore)return;BP.__sbLoopCore=true;
 const S=()=>win.State?.S,save=()=>{try{win.State?.save?.();}catch{}};const chimes=()=>win.StarbellVipChimes;
 const narrow=()=>(win.innerWidth||390)<=430;/* first-play audit 19:34Z item 2: the long price was cut off in the Ultimate button at 390 too; phones get the short forms */
 // --- finish pick (wild fight 3, story-1) ---
 // Before the pick opens, a hit cannot take the lone foe from above 12% straight to 0, so the pick always shows.
 // While it is open, damage over time cannot finish the foe: only the player's own choice does.
 BP.finishPickFloor=function(e,isDot){
  if(!this._vipPickFight||!e?.maxhp||this.liveEnemies().length!==1)return 0;/* story-1 round 10 (director 09:1xZ a): the finish pick is no longer in wild fight 2; it opens in the next harbor wild fight after Gran's two */
  /* review r1 #2: a second hit in the same frame (or a foe already under 10%) is held too, so the pick always opens */if(!this._fp)return Math.min(Math.max(0,e.hp),e.maxhp*PICK.hold);
  return this._fp.open&&isDot?1:0;};
 const ultBtn=()=>doc.getElementById("ult-btn");
 const priceTag=b=>{const btn=ultBtn();if(!btn)return;let t=btn.querySelector(".sb-fp-price");if(!t){t=doc.createElement("span");t.className="sb-fp-price";btn.append(t);}t.textContent=tr(narrow()?TXT.ultShort:TXT.ult);btn.classList.add("sb-fp-pulse");};
 /* starbell-10 plan item 10 / row 52 (H3): the hand finish names its price on its own control too */const handTag=n=>{const btn=doc.getElementById("mv-basic");if(!btn)return;let t=btn.querySelector(".sb-fp-keep");if(!t){t=doc.createElement("span");t.className="sb-fp-price sb-fp-keep";btn.append(t);}const v=tr(TXT.handShort(n));if(t.textContent!==v)t.textContent=v;};
 /* VIP human pace (ACCEPTANCE P2/P3, A3/A6): the pick names its by-hand price in one steady line that stays until the pick resolves (no float re-drawn every 0.9 s); after 6 s idle the same line adds the "pick one" hint, so it is never a 0.85 s toast */
 const fpLabel=b=>{const f=b._fp,ui=doc.getElementById("battle-ui");if(!f?.open||!ui)return;let d=doc.getElementById("sb-fp-label");if(!d){d=doc.createElement("div");d.id="sb-fp-label";d.setAttribute("role","status");d.style.cssText="position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);z-index:8;width:max-content;max-width:calc(100% - 40px);box-sizing:border-box;padding:6px 14px;border-radius:14px;background:#2b2116e6;color:#ffe9a8;font:800 16px/1.3 var(--cb-font-body);text-align:center;pointer-events:none";ui.append(d);}
  const v=(f.said?tr(TXT.idle)+" · ":"")+tr(narrow()?TXT.handShort(f.n):TXT.hand(f.n));if(d.textContent!==v)d.textContent=v;win.SBPace?.claim?.("fp",400);};
 const clearTag=()=>{doc.getElementById("sb-fp-label")?.remove();win.SBPace?.release?.("fp");doc.getElementById("battle-ui")?.classList.remove("sb-fp-open");const btn=ultBtn();btn?.querySelector(".sb-fp-price")?.remove();btn?.classList.remove("sb-fp-pulse");doc.getElementById("mv-basic")?.querySelector(".sb-fp-keep")?.remove();};
 function openPick(b){
  const e=b.liveEnemies()[0];const n=keepOf(b.ult);
  b._fp={open:true,n,at:b.t||0,idleAt:b.t||0,said:false,choice:null,ringAt:-9};
  b.slowmo=Math.max(b.slowmo||0,PICK.slow);priceTag(b);handTag(n);doc.getElementById("battle-ui")?.classList.add("sb-fp-open");/* story-1 (supervisor r4 #3b): on phones the claw button shows only while the pick names its by-hand price */
  fpLabel(b);
 }
 function tickPick(b){
  const f=b._fp;if(!f?.open)return;const e=b.liveEnemies()[0];if(!e)return;f.n=keepOf(b.ult);handTag(f.n);/* N is live: it follows the meter */
  if((b.t||0)-f.ringAt>.9){f.ringAt=b.t||0;b.vfx?.ring?.(e.x,e.y,{r0:(e.r||24)+18,vr:0,life:.85,color:"#ffd36b",width:4});}
  if(!f.said&&(b.t||0)-f.idleAt>=PICK.idle)f.said=true;
  fpLabel(b);
 }
 const upd=BP.update;
 BP.update=function(dt){const r=upd.call(this,dt);
  try{if(this._vipPickFight&&!this.done){if(!this._fp){const es=this.liveEnemies();if(es.length===1&&es[0].hp<=es[0].maxhp*PICK.at+.01)openPick(this);}else tickPick(this);}}catch(err){console.warn("loop-core",err);}
  return r;};
 // Any input by the player resets the idle clock; the Ultimate is the "Ultimate finish" choice.
 for(const m of ["fireBasic","skillQ","skillE","dodge"])if(typeof BP[m]==="function"){const o=BP[m];BP[m]=function(...a){if(this._fp?.open&&(!a[0]||a[0]===this.me?.()))this._fp.idleAt=this.t||0;return o.apply(this,a);};}
 /* story-1 (supervisor r3 #1): wild fight 2 charges no Ultimate at all, so its ready banner never shows */const gainUlt=BP.gainUlt;if(typeof gainUlt==="function")BP.gainUlt=function(...a){if(this._vipWild===2)return;return gainUlt.apply(this,a);};
 const ult=BP.ultimate;
 // The Ultimate finish is castable at any meter while the pick is open; it spends the real energy (so the kept Chimes go).
 BP.ultimate=function(...a){if(this._vipWild===2)return false;/* story-1: wild fight 2 teaches Skill 1 only; the Ultimate (button hidden) waits for fight 3's pick */const f=this._fp;if(!f?.open||f.choice)return ult.apply(this,a);const real=this.ult,cd=this.ultCd;this.ult=100;this.ultCd=0;const ok=ult.apply(this,a);
  if(ok){f.choice="ult";f.n=0;this._vipXpMult=PICK.xp;clearTag();}else{this.ult=real;this.ultCd=cd;}return ok;};
 // --- banking, HP carry, the win-card line ---
 const fin=BP.finish;
 BP.finish=function(w,...rest){const first=!this.done,loop=this._vipWild,fp=this._fp;
  if(first&&fp?.open){fp.open=false;clearTag();if(!fp.choice){fp.choice="hand";fp.n=keepOf(this.ult);}}
  const r=fin.call(this,w,...rest);const s=S();
  if(first&&s&&!loop&&this._vipPickFight&&w&&!this._voluntaryFlee&&fp?.choice){const n=fp.choice==="hand"?fp.n:0,C=chimes();let paid=0;if(n>0&&C)paid=C.bonusChimes("loop:pick",n)/* one key: like the loop fights, a best pays once, so later wild fights cannot farm Chimes */;this._vipBank={n,paid,why:fp.choice,loop:4};rpg(s).pickDone=1;win.__sbLastBank=this._vipBank;save();}/* round 10: the pick fight banks its own choice */
  if(first&&s&&loop&&w&&!this._voluntaryFlee){const R=rpg(s);let bank=0,why=null;
   if(loop===2){bank=keepOf(this._vipW2Energy|0);why="bank";
    const t=(this.team||[]).filter(f=>f?.cat);R.carry={};for(const f of t)R.carry[f.cat.uid]=Math.max(0,Math.min(1,(f.alive?f.hp:0)/Math.max(1,f.maxhp)));R.bench=null;}
   else if(loop===3){bank=keepOf(this.ult);if(R.bench==="go")bank+=BENCH.go;why="bank";/* round 10: wild fight 2 teaches the Ultimate only; an unspent meter is still kept as Chimes */}
   const C=chimes();let paid=0;if(bank>0&&C)paid=C.bonusChimes("loop:w"+loop,bank);
   this._vipBank={n:bank,paid,why,loop};win.__sbLastBank=this._vipBank;save();}
  return r;};
 // Wild fight 3 enters with the carried HP and the bench option (audit line 5); a gentler retry refills to 70% (line 6).
 const G=win.Game?.prototype,start=G?.startBattle;
 if(G&&start&&!G.__sbLoopCoreStart){G.__sbLoopCoreStart=true;G.startBattle=function(...a){const r=start.apply(this,a);const b=this.battle,g=this;
  win.queueMicrotask(()=>win.queueMicrotask(()=>{if(g.battle!==b||!b||b.done||b._vipWild!==3)return;const R=rpg(S()||{});
   b._vipW3=W3;for(const e of b.enemies||[])e.dmg*=W3.dmg;
   for(const f of b.team||[]){if(!f?.cat)continue;const hp=b._vipGentle?Math.max(.7,enterHp(R.carry?.[f.cat.uid],R.bench)):enterHp(R.carry?.[f.cat.uid],R.bench);f.hp=Math.max(1,Math.round(f.maxhp*hp));if(f===b.me?.())b._vipEnterPct=Math.round(100*hp);}}));
  return r;};}
 // The win card names the trade in one line above Continue (audit line 4; Chimes counted by the same N as the ring).
 new win.MutationObserver(()=>{const bank=win.__sbLastBank;if(!bank)return;const card=doc.getElementById("sb-rpg-card");if(!card||card.querySelector(".sb-bank-line"))return;
  const go=card.querySelector(".rc-go");if(!go)return;const p=doc.createElement("p");p.className="sb-bank-line";p.dataset.kept=String(bank.n);
  p.textContent=bank.why==="ult"?tr(TXT.xp):tr(TXT.kept(bank.n));(card.querySelector(".rc-hint,.rc-pull")||go).before(p);win.__sbLastBank=null;}).observe(doc.body,{childList:true,subtree:true});
 // --- prep card notes (wild fight 2) and Gran's bench card (before wild fight 3) ---
 const panel=doc.getElementById("panel");
 if(panel)new win.MutationObserver(()=>{if(!panel.classList.contains("open"))return;const card=panel.querySelector(".card"),go=panel.querySelector("#bp-go"),s=S();
  if(!card||!go||!s||card.dataset.sbLoop||s.resonanceExploration?.location!=="harbor")return;const n=nextLoop(s);if(!n)return;card.dataset.sbLoop=String(n);
  /* starbell-10 (scorer B 9d en 049): no rules line before the fight; each finish names its cost on its own control (H3) *//* story-1: slot 2 now opens after the fight-3 win, so the fight-3 prep card has no slot-2 note *//* starbell-10 plan item 15 (rows 48-52): the first wild fight starts from the walk itself, once per save; a retry still shows this card *//* story-1 round 11 (director 09:2xZ (2)): the walk now opens the lure card, two buttons in the bench layout */if(n===2&&!rpg(s).w1Go&&go&&!go.disabled){lure(card,go,s);return;}
  if(n===3&&rpg(s).carry&&!rpg(s).bench)bench(card,go,s);
 }).observe(panel,{attributes:true,attributeFilter:["class"],childList:true,subtree:true});
 function lure(card,go,s){
  const R=rpg(s),C=chimes(),bal=C?.chimeState?.()?.bal|0;
  const box=doc.createElement("div");box.className="sb-bench sb-lure";box.setAttribute("role","group");/* VIP human pace (P8, A2): a tap in the first 0.5 s does not choose */const gk="sb-lure";win.SBPace?.mark?.(gk);
  const h=doc.createElement("h3");h.textContent=tr(TXT.lureTitle);const p=doc.createElement("p");p.className="sub";p.textContent=tr(TXT.lureHave(bal));box.append(h,p);
  const row=(key,label,primary,disabled)=>{const b=doc.createElement("button");b.type="button";b.className="btn "+(primary?"gold":"ghost")+" sb-lure-"+key;b.textContent=label+(disabled?" "+tr(TXT.noChime):"");b.disabled=!!disabled;
   b.onclick=()=>{if(win.SBPace&&!win.SBPace.ready(gk))return;if(key==="lure"&&!C?.spendChimes?.(1))return;R.w1Go=1;R.w1Lure=key==="lure"?1:0;save();box.remove();go.hidden=false;go.click?.();};return b;};
  box.append(row("fight",tr(TXT.lureGo),true),row("lure",tr(TXT.lure),false,bal<1));
  go.hidden=true;let slot=go;while(slot.parentElement&&slot.parentElement!==card)slot=slot.parentElement;(slot.parentElement===card?slot:go).before(box);
 }
 function bench(card,go,s){
  const R=rpg(s),me=(s.cats||[]).find(c=>c?.protagonist)||s.cats?.[0],carry=R.carry?.[me?.uid]??1,C=chimes(),bal=C?.chimeState?.()?.bal|0;
  const box=doc.createElement("div");box.className="sb-bench";box.setAttribute("role","group");/* VIP human pace (P8, A2) */const gk="sb-bench";win.SBPace?.mark?.(gk);
  const h=doc.createElement("h3");h.textContent=tr(TXT.benchTitle);const p=doc.createElement("p");p.className="sub";p.textContent=tr(TXT.benchHp(Math.round(enterHp(carry,null)*100)));box.append(h,p);
  const row=(key,label,primary,disabled)=>{const b=doc.createElement("button");b.type="button";b.className="btn "+(primary?"gold":"ghost")+" sb-bench-"+key;b.textContent=label+(disabled?" "+tr(TXT.noChime):"");b.disabled=!!disabled;
   b.onclick=()=>{if(win.SBPace&&!win.SBPace.ready(gk))return;if(key==="heal"&&!C?.spendChimes?.(1))return;R.bench=key;save();box.remove();go.hidden=false;go.click?.();};return b;};
  const at=o=>tr(TXT.enter(Math.round(100*enterHp(carry,o))));box.append(row("rest",tr(TXT.rest(Math.round(100*enterHp(carry,"rest"))-Math.round(100*enterHp(carry,null)),Math.round(100*enterHp(carry,null))>=100))+at("rest"),true),row("heal",tr(TXT.heal)+at("heal"),false,bal<1),row("go",tr(TXT.go)+at(null),false));
  /* starbell-9b blocker (lane 4, 58ab6e053): #bp-go sits inside a row, and the :has(.sb-bench) rule hides every direct child of the card but the bench, so a bench placed beside #bp-go was hidden with its row and wild fight 3 could not start. The bench is now a direct child of the card. */
  go.hidden=true;let slot=go;while(slot.parentElement&&slot.parentElement!==card)slot=slot.parentElement;(slot.parentElement===card?slot:go).before(box);
 }
}
if(typeof window!=="undefined"&&window.document)install(window);
