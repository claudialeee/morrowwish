// VIP Starbell 铃纹 Bell Talents: one pick per protagonist level, three paths, ordered within a path.
const tr=x=>window.MorrowwishI18n?.get?.()==="zh"?x[0]:x[1];
export const GATES=[2,3,5,7];
export const PATHS=Object.freeze([
 {id:"answer",name:["回铃","Answer"],color:"#f3c969",talents:[
  {id:"clear-note",name:["清音","Clear Note"],text:["回响多得 10 点必杀能量；完美回响打掉守卫 6% 生命。普通战斗每打中 4 下，多得 8 点能量。","Echoes give +10 extra ultimate; a perfect echo deals 6% of the guardian's HP. In ordinary fights, every 4th hit gives +8 ultimate."],luna:[["好铃都是这么调的，亮一点，远一点。","Good bells are tuned like this. A little brighter, a little farther."],["做这只铃的时候，我特意让它响得亮一点。","When I made this bell, I tuned it a little brighter on purpose."]]},
  {id:"lingering",name:["余韵","Lingering Ring"],text:["回响后 3 秒，守卫多受 20% 伤害。","For 3 s after an echo, the guardian takes 20% more damage."],luna:[["铃声停了，余音还在。","The ring stops. The echo doesn't."],["你以前总说，余音比铃声还长。","You used to say the echo lasts longer than the ring."]]},
  {id:"quick-chord",name:["连响","Quick Chord"],text:["连续 2 次回响就成和弦（原来 3 次），和弦给 70 点必杀能量。","A chord after 2 chained echoes (was 3); a chord gives 70 ultimate."],luna:[["两声就够了，别贪。","Two is enough. Don't be greedy."],["我们以前一呼一应，两声就够。","We only ever needed two notes: one call, one answer."]]},
  {id:"riposte",name:["回响反击","Echo Riposte"],text:["完美回响再打掉守卫 12% 生命，并让它的下一招晚 1.2 秒。冷却 10 秒。","A perfect echo also deals 12% of the guardian's HP and delays its next attack by 1.2 s. 10 s cooldown."],luna:[["它怎么打过来，就怎么还回去。","Send it back the way it came."],["这一招，还是你教我的。","You're the one who taught me this."]]}]},
 {id:"ward",name:["护铃","Ward"],color:"#9fd6c8",talents:[
  {id:"shroud",name:["铃罩","Bell Shroud"],text:["回响后，场上两只猫得到 3 秒护罩。冷却 6 秒。","After an echo, both cats on the field get a 3 s ward. 6 s cooldown."],luna:[["铃响的地方，坏东西靠不近。","Where the bell rings, bad things keep away."],["这只铃，我是照着护身符做的。","I made this bell like a charm, to keep you safe."]]},
  {id:"steady-ear",name:["稳音","Steady Ear"],text:["回响判定晚一点也算，多出 50 毫秒。","Echoes count a little later: +50 ms on the late side."],luna:[["别急，听完再答。","Don't rush. Hear it out, then answer."],["你摇铃总是太急，我都来不及答。我就教你，摇完等一等。","You always rang so fast I barely had time to answer. So I taught you to wait a beat after ringing."]]},
  {id:"last-toll",name:["守铃","Bellwatch"],text:["每只猫每场一次：倒下时留 1 点生命，并无敌 1.5 秒。","Once per cat per battle: a knockout leaves 1 HP and 1.5 s of invulnerability."],luna:[["铃还在响，就别倒下。","While the bell still rings, don't fall."],["我说过，铃响一天，我就守一天。","I told you: as long as the bell rings, I'll keep watch."]]},
  {id:"soothing",name:["抚音","Soothing Peal"],text:["每次回响，场上两只猫各回 5% 生命。","Each echo heals both cats on the field for 5%."],luna:[["好听的铃声，能让你喘口气。","A good ring lets you catch your breath."],["你累的时候，我就回这一声。","When you were tired, I answered with this one."]]}]},
 {id:"harmony",name:["合铃","Harmony"],color:"#c7b4f0",talents:[
  {id:"two-voices",name:["双声","Two Voices"],text:["伙伴专长每场能用两次；回响后，下一下攻击多 40% 伤害。","Companion talents can fire twice per battle; the next hit after an echo deals +40%."],luna:[["一只铃响不远，两只就不一样了。","One bell doesn't carry far. Two is different."],["以前我们俩，总是一个摇、一个答。","Back then, one of us rang and the other answered."]]},
  {id:"in-tune",name:["同频","In Tune"],text:["场上两只猫生命都在一半以上时，伤害 +12%。","While both cats on the field are above half HP, they deal 12% more."],luna:[["音对上了，力气也对上了。","When the notes match, so does the strength."],["我们以前就是这样，一个眼神就够。","That's how we were. One look was enough."]]},
  {id:"chorus",name:["合鸣","Chorus"],text:["和弦时，伙伴专长可以再用一次，两只猫各回 10% 生命。","A chord lets companion talents fire again and heals the pair 10%."],luna:[["大家一起响，才叫合鸣。","It's only a chorus when everyone rings."],["以前六座古铃一呼一应的时候，你总是笑。","Back when the six bells called and answered, you were always laughing."]]},
  {id:"one-heart",name:["双铃一心","One Heart"],text:["每场第一次有伙伴倒下，它会带着 30% 生命站起来。","The first partner knocked out each battle gets back up with 30% HP."],luna:[["两只铃，一颗心。","Two bells. One heart."],["上次你一个人扛，我没拦住。这次我就在你旁边。","Last time you carried it alone, and I couldn't stop you. This time I'm right beside you."]]}]}
]);
const ALL=PATHS.flatMap(p=>p.talents.map((t,i)=>({...t,path:p.id,tier:i,gate:GATES[i]})));
const byId=Object.fromEntries(ALL.map(t=>[t.id,t]));
const hero=S=>S?.cats?.find(c=>c?.protagonist)||null;
const revealed=S=>(S?.resonance?.completed||[]).includes("library:M-03");
// Drops unknown ids, out-of-order picks and picks whose level gate no longer holds; extra points are refunded by recount.
export function talentState(S=globalThis.State?.S){
 if(!S)return null;
 let t=S.vipBellTalents;
 if(!t||typeof t!=="object"||t.v!==1)t=S.vipBellTalents={v:1,picks:[],seen:1,respecs:0};
 const level=hero(S)?.level||1,kept=[],tierOf={};
 for(const id of Array.isArray(t.picks)?t.picks:[]){const x=byId[id];if(!x||kept.includes(id)||x.gate>level||(tierOf[x.path]|0)!==x.tier)continue;kept.push(id);tierOf[x.path]=x.tier+1;}
 const cap=Math.max(0,level-1)+(S.vipChimes?.extra|0);
 t.picks=kept.slice(0,cap);t.seen=Math.max(1,t.seen|0);t.respecs=t.respecs|0;
 return t;
}
export function points(S=globalThis.State?.S){const t=talentState(S);if(!t)return 0;return Math.max(0,(hero(S)?.level||1)-1+(S.vipChimes?.extra|0)-t.picks.length);}
export function offers(S=globalThis.State?.S){
 const t=talentState(S);if(!t)return [];const level=hero(S)?.level||1;
 return PATHS.map(p=>p.talents.find(x=>!t.picks.includes(x.id))).filter(Boolean).map(x=>byId[x.id]).filter(x=>x.gate<=level);
}
export function pick(id){
 const st=globalThis.State,S=st?.S;if(!points(S)||!offers(S).some(x=>x.id===id))return false;
 const t=talentState(S);t.picks.push(id);const r=st.save?.();if(r&&r.ok===false){t.picks.pop();return false;}return true;
}
export function respec(){const st=globalThis.State,S=st?.S,t=talentState(S);if(!t||!t.picks.length)return false;const old=t.picks;t.picks=[];t.respecs++;const r=st.save?.();if(r&&r.ok===false){t.picks=old;t.respecs--;return false;}return true;}
export function has(id,S=globalThis.State?.S){return !!S?.vipBellTalents?.picks?.includes(id);}
// Talents act only in fights where the protagonist is on the field.
const active=(b,id)=>has(id)&&b?.team?.some(f=>f.alive&&f.cat?.protagonist);
export const effects=Object.freeze({
 echoUlt:b=>active(b,"clear-note")?10:0,
 perfectPct:b=>active(b,"clear-note")?.06:.03,
 lateWiden:b=>active(b,"steady-ear")?50:0,
 chordAt:b=>active(b,"quick-chord")?2:3,
 chordUlt:b=>active(b,"quick-chord")?70:100,
 companionUses:b=>active(b,"two-voices")?2:1,
 // Called after every landed echo with the guardian (if any).
 onEcho(b,r,perfect,e){
  const field=b.team.filter(f=>f.alive);
  if(active(b,"lingering"))r.lingerUntil=b.t+3;
  if(active(b,"two-voices"))b._twoVoicesNext=true;
  if(active(b,"soothing"))for(const f of field)b.healUnit(f,f.maxhp*.05);
  if(active(b,"shroud")&&!(b._shroudCd>b.t)){b._shroudCd=b.t+6;for(const f of field)f.shieldT=Math.max(f.shieldT||0,3);}
  if(perfect&&e&&active(b,"riposte")&&!(b._riposteCd>b.t)){b._riposteCd=b.t+10;b.hurtEnemy(e,e.maxhp*.12,e.x,e.y,true);r.next=(r.next||0)+1.2;b.vfx?.ring?.(e.x,e.y,{r0:16,vr:320,life:.6,color:"#f3c969",width:6});}
 },
 onChord(b){
  if(!active(b,"chorus"))return;
  b.companionTalentUses={};b.companionTalentAt={};for(const f of b.team.filter(f=>f.alive))b.healUnit(f,f.maxhp*.10);
 }
});
// Battle prototype patches: damage multipliers, the ordinary-fight ult trickle, and the two KO saves.
export function installBellTalents(BP){
 if(!BP||BP.__bellTalents)return;BP.__bellTalents=true;
 const hurt=BP.hurtEnemy;
 BP.hurtEnemy=function(e,dmg,fx,fy,isDot,...rest){
  if(e&&this.team&&dmg>0){
   const r=this.regionalCombat;
   if(r?.lingerUntil>this.t&&e.regionalEnemy)dmg*=1.2;
   if(active(this,"in-tune")){const field=this.team.filter(f=>f.alive);if(field.length>=2&&field.every(f=>f.hp>f.maxhp*.5))dmg*=1.12;}
   if(!isDot&&this._twoVoicesNext){this._twoVoicesNext=false;dmg*=1.4;}
   if(!isDot&&!r&&active(this,"clear-note")){this._clearNoteHits=(this._clearNoteHits|0)+1;if(this._clearNoteHits%4===0)this.gainUlt(8);}
  }
  return hurt.call(this,e,dmg,fx,fy,isDot,...rest);
 };
 const faint=BP.onFaint;
 BP.onFaint=function(f,...rest){
  f=f||this.me();
  if(f&&f.cat&&this.team?.includes(f)){
   if(active(this,"last-toll")&&!f._lastToll){f._lastToll=true;f.alive=true;f.hp=1;f.status={};f.tags=[];f.inv=Math.max(f.inv||0,1.5);this.vfx?.ring?.(f.x,f.y,{r0:6,vr:300,life:.45,color:"#9fd6c8",width:5});this.game?.toast?.({zh:"守铃！还撑得住。",en:"Bellwatch! Still standing."});return;}
   if(active(this,"one-heart")&&!f.cat.protagonist&&!this._oneHeart){this._oneHeart=true;f.alive=true;f.hp=f.maxhp*.3;f.status={};f.tags=[];f.inv=Math.max(f.inv||0,1);this.vfx?.ring?.(f.x,f.y,{r0:6,vr:300,life:.45,color:"#c7b4f0",width:5});this.game?.toast?.({zh:"双铃一心！伙伴站起来了。",en:"One Heart! Your partner gets back up."});return;}
  }
  return faint.call(this,f,...rest);
 };
}
// ---- Picker: one card per path, opened when the protagonist has unspent points after a level-up.
let open=null;
function picker(){
 const S=globalThis.State?.S,t=talentState(S);if(!t||open)return;
 const shown=revealed(S)?1:0,first=!t.picks.length&&!t.respecs;
 const root=document.createElement("div");root.className="vip-talents";root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");
 Object.assign(root.style,{position:"fixed",inset:"0",zIndex:"90",display:"grid",placeItems:"center",background:"rgba(20,16,34,.82)",padding:"12px",overflowY:"auto"});
 const panel=document.createElement("div");Object.assign(panel.style,{width:"min(560px,100%)",background:"#2b2140",color:"#f8efd8",borderRadius:"18px",padding:"16px",boxShadow:"0 10px 40px rgba(0,0,0,.4)"});
 root.append(panel);document.body.append(root);open=root;
 const drop=()=>{window.removeEventListener("keydown",onKey,true);window.removeEventListener("morrowwish-language-change",render);window.removeEventListener("cat-bond-active-save-changed",drop);root.remove();open=null;window.dispatchEvent(new CustomEvent("starbell-vip-talents"));};
 const close=()=>{if(globalThis.State?.S===S){t.seen=hero(S)?.level||1;globalThis.State.save?.();}drop();};
 // Window capture runs before the Book and panel Escape handlers, so Escape closes only the picker.
 const onKey=e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close();}};window.addEventListener("keydown",onKey,true);
 function render(){
  if(globalThis.State?.S!==S){close();return;}
  const list=offers(S),left=points(S);panel.replaceChildren();
  const h=document.createElement("h2");h.style.cssText="margin:0 0 6px;font-size:1.2rem;text-align:center";h.textContent=tr(["暮铃给小铃调音","Luna tunes your bell"]);panel.append(h);
  const intro=document.createElement("p");intro.style.cssText="margin:0 0 10px;text-align:center;line-height:1.5;opacity:.9";
  intro.textContent=first?tr(shown?["暮铃：这只铃是我做的。我来给它调调音。","Luna: I made this bell. Let me tune it for you."]:["你：你好像很熟悉这只铃？ 暮铃：修铃的猫，都这样。","You: You seem to know this bell well. Luna: Bell-menders all do."]):tr(["选一道铃纹。还剩 "+left+" 点。","Pick a bell talent. "+left+" point"+(left===1?"":"s")+" left."]);panel.append(intro);
  const grid=document.createElement("div");grid.style.cssText="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))";panel.append(grid);
  for(const x of left?list:[]){
   const p=PATHS.find(q=>q.id===x.path),card=document.createElement("button");card.type="button";
   card.style.cssText=`text-align:left;border:2px solid ${p.color};border-radius:14px;background:#3a2d55;color:inherit;padding:10px;min-height:44px;cursor:pointer;font:inherit`;
   card.innerHTML='<small></small><b style="display:block;font-size:1.05rem;margin:2px 0 4px"></b><span style="display:block;font-size:.88rem;line-height:1.45"></span><i style="display:block;margin-top:6px;font-size:.82rem;opacity:.85"></i>';
   card.querySelector("small").textContent=tr(p.name)+" · "+tr(["第","Tier "])+(x.tier+1)+tr(["阶",""]);card.querySelector("b").textContent=tr(x.name);card.querySelector("span").textContent=tr(x.text);card.querySelector("i").textContent=tr(["暮铃：","Luna: "])+tr(x.luna[shown]);
   card.onclick=()=>{if(globalThis.State?.S!==S){drop();return;}if(pick(x.id)){window.__game?.toast?.({zh:"铃纹：「"+x.name[0]+"」",en:"Bell talent: "+x.name[1]});if(!points(S)||!offers(S).length)close();else{render();panel.querySelector("button")?.focus();}}};
   grid.append(card);
  }
  const later=document.createElement("button");later.type="button";later.style.cssText="display:block;margin:12px auto 0;min-height:44px;padding:8px 24px;border-radius:999px;border:1px solid #f8efd8;background:transparent;color:inherit;font:inherit;cursor:pointer";
  later.textContent=left&&list.length?tr(["以后再选","Decide later"]):tr(["好","OK"]);later.onclick=close;panel.append(later);
 }
 window.addEventListener("morrowwish-language-change",render);window.addEventListener("cat-bond-active-save-changed",drop);render();panel.querySelector("button")?.focus();
}
export function openTalentPicker(){picker();}
// Checks after result cards and on the map or in the garden, so every XP path is covered.
function check(){
 const S=globalThis.State?.S,g=window.__game;if(!S||open||!g||!["map","yard"].includes(g.scene))return;
 if(window.__sbRpgCardPending||document.querySelector("#panel.open,.cb-story-overlay,.res-chapter-cinematic,#sb-rpg-card")||window.ResonanceBook?.canOpen?.()===false)return;
 const t=talentState(S),level=hero(S)?.level||1;
 if(level>t.seen&&points(S)&&offers(S).length)picker();
 else if(level>t.seen)t.seen=level;
}
if(typeof window!=="undefined"){setInterval(check,1200);window.StarbellBellTalents=Object.freeze({PATHS,points,offers,pick,respec,has,effects,open:openTalentPicker,state:talentState});}
