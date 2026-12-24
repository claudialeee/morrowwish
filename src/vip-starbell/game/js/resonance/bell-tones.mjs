import {beaten} from "./guardian-trials.mjs?v=vip-story-14g";
import {chimeState} from "./vip-chimes.mjs?v=vip-story-45";
// VIP Starbell 铃音调式 Bell Tones: each beaten guardian grants its land's tone. Equip 2 before a guardian
// fight (3 from protagonist level 5). A tone changes what a landed echo does; some pairs ring a named Chord,
// shown as ??? until it first sounds, then remembered in the save (State.S.vipTones.chords).
const zh=()=>globalThis.window?.MorrowwishI18n?.get?.()==="zh";
export const TONES=Object.freeze([
 {id:"tide",from:["harbor"],name:["潮音","Tide"],text:["完美回响时，场上两只猫各回 6% 生命。","A perfect echo heals both cats 6%."],source:["铃舌兽","the Belltongue Beast"]},
 {id:"mirror",from:["tidecave"],name:["镜音","Mirror"],text:["没答假铃、接住真铃：星铃和弦进度 +1，必杀能量 +8。","Skip a Fake chime, land the true one: +1 toward the Starbell Chord, +8 ultimate."],source:["仿铃精","Mockingtongue"]},
 {id:"root",from:["forest"],name:["根音","Root"],text:["每次回响，守卫的下一招晚 0.8 秒。","Each echo delays the guardian's next cast by 0.8 s."],source:["古根巨兽","the Ancient Root Beast"]},
 {id:"lantern",from:["forge"],name:["灯音","Lantern tone"],text:["回响后，接下来 3 下打守卫伤害 +25%。","After an echo, your next 3 hits on the guardian deal +25%."],source:["剪影兽","the Shadow Beast"]},
 {id:"gale",from:["sky"],name:["风音","Gale"],text:["回响后，闪避立刻可以再用。","An echo resets the dodge cooldown."],source:["裂风幻兽","the Riftwind Wyrm"]},
 {id:"star",from:["library","starfall","mastery"],name:["星音","Star"],text:["连续第 3、6、9……次回响，再打掉守卫 5% 生命。","Every 3rd echo in a row also deals 5% of the guardian's HP."],source:["镜中幻灵、星蚀幻灵或星轨大师试炼","the Mirror or Eclipse Wraith, or the Orbital Master Trial"]}
]);
export const CHORDS=Object.freeze([
 {id:"deep-roots",pair:["tide","root"],name:["深根","Deep Roots"],text:["两只猫生命都过半时，根音的延迟翻倍。","While both cats are above half HP, Root's delay doubles."]},
 {id:"windlit",pair:["lantern","gale"],name:["灯随风","Windlit"],text:["灯音生效时闪避，灯音重新算满 3 下（每次回响一次）。","Dodging during Lantern refreshes it to 3 hits (once per echo)."]},
 {id:"echo-mirror",pair:["mirror","star"],name:["回声镜","Echo Mirror"],text:["没答的假铃也算进星音的连续次数。","A skipped Fake counts toward Star's run."]}
]);
const toneById=Object.fromEntries(TONES.map(t=>[t.id,t])),chordById=Object.fromEntries(CHORDS.map(c=>[c.id,c]));
// Every battle line this module can show. Battle toasts must fit 17 zh / 38 en characters.
export const NOTICES=Object.freeze({
 mirror:["镜音：识破假铃！","Mirror: you saw through the Fake!"],
 ...Object.fromEntries(CHORDS.map(c=>["chord:"+c.id,["新和弦：「"+c.name[0]+"」！","New chord: "+c.name[1]+"!"]]))
});
const hero=S=>S?.cats?.find(c=>c?.protagonist)||null;
export function slots(S=globalThis.State?.S){return (hero(S)?.level||1)>=5?3:2;}
// Ownership is read from the save every time, so it can never drift: a bell record, the boss flag or the
// guardian's story scene (older saves have no bell record) all count, the same rule Guardian Trials use.
export function owned(S=globalThis.State?.S){
 if(!S)return [];
 return TONES.filter(t=>t.from.some(k=>beaten(S,k))).map(t=>t.id);
}
// Drops unknown, unowned and duplicate tones; trims to the slot count. Until the player first
// changes the loadout, the first owned tones are equipped for them.
export function toneState(S=globalThis.State?.S){
 if(!S)return null;
 let t=S.vipTones;
 if(!t||typeof t!=="object"||t.v!==1)t=S.vipTones={v:1,equip:[],chords:[],touched:false};
 const own=owned(S),cap=slots(S);
 const equip=t.touched?[...new Set(Array.isArray(t.equip)?t.equip:[])].filter(id=>own.includes(id)):own;
 t.equip=equip.slice(0,cap);
 t.chords=[...new Set(Array.isArray(t.chords)?t.chords:[])].filter(id=>chordById[id]);
 t.touched=!!t.touched;
 t.worn=[...new Set([...(Array.isArray(t.worn)?t.worn:[]),...t.equip])].filter(id=>toneById[id]);
 return t;
}
// Changing tones: taking one off is free, and so is the first time a tone is ever worn. Putting a tone back on
// after it came off costs SWAP_COST 铃音, so trying a new tone is free and swapping back and forth costs a little.
export const SWAP_COST=1;
export function toneCost(id,S=globalThis.State?.S){const t=toneState(S);if(!t||!toneById[id]||t.equip.includes(id))return 0;return t.worn.includes(id)?SWAP_COST:0;}
export function equipped(S=globalThis.State?.S){return toneState(S)?.equip||[];}
export function discovered(id,S=globalThis.State?.S){return !!S?.vipTones?.chords?.includes(id);}
// Returns {ok, reason}: reason is "locked" (not owned) or "full" (every slot used) or "save".
export function toggle(id,S=globalThis.State?.S){
 const st=globalThis.State,t=toneState(S);if(!t||!toneById[id])return {ok:false,reason:"locked"};
 if(!owned(S).includes(id))return {ok:false,reason:"locked"};
 const old=[...t.equip],wasTouched=t.touched,oldWorn=[...t.worn];let cost=0,c=null;
 if(old.includes(id))t.equip=old.filter(x=>x!==id);
 else{
  if(old.length>=slots(S))return {ok:false,reason:"full"};
  cost=t.worn.includes(id)?SWAP_COST:0;
  if(cost){c=chimeState(S);if(!c||c.bal<cost)return {ok:false,reason:"chimes",cost};c.bal-=cost;}
  t.equip=[...old,id];if(!t.worn.includes(id))t.worn.push(id);
 }
 t.touched=true;
 const r=S===st?.S?st.save?.():null;if(r&&r.ok===false){t.equip=old;t.touched=wasTouched;t.worn=oldWorn;if(c)c.bal+=cost;return {ok:false,reason:"save"};}
 return {ok:true,cost};
}
// ---- In battle. Per-fight state lives on b.regionalCombat.tones, so a new fight always starts clean.
export function startFight(b){
 const r=b?.regionalCombat;if(!r)return null;
 if(!b.libraryEncounter?.bossId){r.tones=null;return null;}
 const S=globalThis.State?.S,equip=[...equipped(S)];
 r.tones={equip,chords:CHORDS.filter(c=>c.pair.every(p=>equip.includes(p))).map(c=>c.id),lantern:0,windlitUsed:false,run:0,gap:0,save:S};
 return r.tones;
}
const on=(t,id)=>!!t?.equip?.includes(id);
const chordOn=(t,id)=>!!t?.chords?.includes(id);
// Tone lines fire inside an echo, and the "Echo landed" line that follows would replace them in the same
// frame; show them just after it instead (past the ticker's 950 ms throttle), while the same fight is on.
export const toneTiming={sayDelay:1000};
const say=(b,key)=>{const n=NOTICES[key];if(!n)return;const show=()=>b?.game?.toast?.({zh:n[0],en:n[1]});
 if(!(toneTiming.sayDelay>0)||typeof setTimeout!=="function")return show();
 setTimeout(()=>{if(b?.game&&(b.game.battle===b||b.game.battle===undefined))show();},toneTiming.sayDelay);};
// First time a chord sounds: remember it and say so. Returns true only on that first time.
function discover(b,id){
 const t=b?.regionalCombat?.tones,S=t?.save,st=globalThis.State;if(!S||S!==st?.S)return false;
 const v=toneState(S);if(v.chords.includes(id))return false;
 v.chords.push(id);st.save?.();say(b,"chord:"+id);
 globalThis.dispatchEvent?.(new CustomEvent("starbell-vip-tones",{detail:{chord:id}}));
 return true;
}
// Star: a run of landed echoes, broken by any eligible chime that was not answered since the last echo.
// `pending` is 1 when the current cast's echo has not been counted as a hit yet.
function starStep(b,r,e,pending){
 const t=r.tones,s=r.echo||{},gap=(s.eligible|0)-(s.hits|0)-pending;
 if(gap>t.gap)t.run=0;t.gap=gap;t.run++;
 if(t.run%3===0&&e&&e.alive!==false&&e.hp>0)b.hurtEnemy(e,e.maxhp*.05,e.x,e.y,true);
}
export const effects=Object.freeze({
 // Called after every landed echo, next to the Bell Talents hook (r.next is already set).
 onEcho(b,r,perfect,e){
  const t=r?.tones;if(!t?.equip?.length)return;
  const field=(b.team||[]).filter(f=>f.alive);
  if(perfect&&on(t,"tide"))for(const f of field)b.healUnit(f,f.maxhp*.06);
  if(on(t,"root")){
   let delay=.8;
   if(chordOn(t,"deep-roots")&&field.length>=2&&field.every(f=>f.hp>f.maxhp*.5)){delay*=2;discover(b,"deep-roots");}
   r.next=(r.next||0)+delay;
  }
  if(on(t,"lantern")){t.lantern=3;t.windlitUsed=false;}
  if(on(t,"gale"))for(const f of field)f.dodgeCd=0;
  if(on(t,"star"))starStep(b,r,e,0);
 },
 // Called when the true chime of a decoy cast is answered, so the Fake was left alone. Runs before the echo lands.
 onDecoySkip(b,r){
  const t=r?.tones;if(!t?.equip?.length)return;
  let told=false;
  if(chordOn(t,"echo-mirror")){starStep(b,r,b.liveEnemies?.()[0],1);told=discover(b,"echo-mirror");}
  if(on(t,"mirror")){const s=r.echo;if(s)s.chain=(s.chain|0)+1;b.gainUlt(8);if(!told)say(b,"mirror");}
 }
});
// Lantern on guardian hits, Gale/Windlit on dodges. Installed next to the Bell Talents patches.
export function installBellTones(BP){
 if(!BP||BP.__bellTones)return;BP.__bellTones=true;
 const hurt=BP.hurtEnemy;
 BP.hurtEnemy=function(e,dmg,fx,fy,isDot,...rest){
  const t=this.regionalCombat?.tones;
  if(t?.lantern>0&&!isDot&&dmg>0&&e?.regionalEnemy){dmg*=1.25;t.lantern--;}
  return hurt.call(this,e,dmg,fx,fy,isDot,...rest);
 };
 const dodge=BP.dodge;
 BP.dodge=function(f,...rest){
  const res=dodge.call(this,f,...rest),t=this.regionalCombat?.tones;
  if(res!==false&&t?.lantern>0&&!t.windlitUsed&&chordOn(t,"windlit")){t.lantern=3;t.windlitUsed=true;discover(this,"windlit");}
  return res;
 };
}
// ---- Guardian prep row: one toggle per tone (locked ones say where they come from), then the chords.
const BTN="min-height:44px;padding:6px 8px;border-radius:10px;border:1px solid #b8862f;font:inherit;text-align:left;cursor:pointer;line-height:1.35";
export function prepRow(opts,en=!zh()){
 const st=globalThis.State,S=st?.S;if(!S||typeof document==="undefined")return null;
 const L=x=>en?x[1]:x[0];
 const row=document.createElement("div");row.className="cb-prep-tones";
 row.style.cssText="margin:8px 0;padding:8px 10px;border:1px solid #d9bf8a;border-radius:10px;background:#fbf3df;color:#5b4a35;font-size:12.5px;line-height:1.4";
 let status="";
 function render(){
  if(globalThis.State?.S!==S){row.remove();return;}
  const t=toneState(S),own=owned(S),cap=slots(S);row.replaceChildren();
  const head=document.createElement("div");head.style.cssText="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;margin-bottom:6px";
  const title=document.createElement("b");title.textContent=L(["铃音调式 · 已带 "+t.equip.length+"/"+cap,"Bell Tones · "+t.equip.length+"/"+cap+" equipped"]);
  const note=document.createElement("span");note.style.opacity=".85";
  note.textContent=status||(own.length?(cap<3?L(["主角 5 级开第 3 格","3rd slot at protagonist Lv 5"]):L(["点一下装上或卸下","Tap to equip or remove"])):L(["打赢守卫，就能得到它那片土地的铃音。","Beat a guardian to earn its land's tone."]));
  head.append(title,note);row.append(head);
  const grid=document.createElement("div");grid.style.cssText="display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))";row.append(grid);
  for(const x of TONES){
   const have=own.includes(x.id),on=t.equip.includes(x.id),btn=document.createElement("button");btn.type="button";btn.dataset.tone=x.id;
   btn.style.cssText=BTN+(on?";background:#b8862f;color:#fff":";background:transparent;color:inherit")+(have?"":";opacity:.55;cursor:default");
   btn.setAttribute("aria-pressed",String(on));btn.disabled=!have;
   const fee=have&&!on?toneCost(x.id,S):0,b=document.createElement("b");b.style.display="block";b.textContent=L(x.name)+(on?L([" · 已带"," · on"]):fee?L([" · 换上 "+fee+" 铃音"," · "+fee+" chime to wear"]):"");
   const s=document.createElement("small");s.style.display="block";s.textContent=have?L(x.text):L(["打赢"+x.source[0]+"后获得","Earned by beating "+x.source[1]]);
   btn.append(b,s);
   btn.onclick=()=>{const r=toggle(x.id,S);status=r.ok?"":r.reason==="full"?L(["格子满了，先卸下一个","All slots used: remove one first"]):r.reason==="save"?L(["没能保存，请再试一次","Could not save. Try again."]):r.reason==="chimes"?L(["铃音不够：再换上要 "+r.cost+" 铃音","Not enough chimes: wearing it again costs "+r.cost]):"";render();row.querySelector('[data-tone="'+x.id+'"]')?.focus();};
   grid.append(btn);
  }
  const chords=document.createElement("div");chords.style.cssText="margin-top:6px";
  const ch=document.createElement("b");ch.textContent=L(["和弦 "+t.chords.length+"/"+CHORDS.length+"：","Chords "+t.chords.length+"/"+CHORDS.length+": "]);chords.append(ch);
  for(const c of CHORDS){
   const known=t.chords.includes(c.id),ready=c.pair.every(p=>t.equip.includes(p)),line=document.createElement("div");
   const pair=c.pair.map(p=>L(toneById[p].name)).join(" + ");
   line.textContent=known?(en?c.name[1]+" ("+pair+"): "+c.text[1]+(ready?" · ready":""):c.name[0]+"（"+pair+"）："+c.text[0]+(ready?" · 已带上":"")):L(["???：某两种调式一起带进战斗，才会响起","???: two tones, rung together in a fight"]);
   chords.append(line);
  }
  row.append(chords);
 }
 render();return row;
}
if(typeof window!=="undefined")window.StarbellBellTones=Object.freeze({TONES,CHORDS,owned,slots,equipped,toggle,toneCost,SWAP_COST,discovered,state:toneState,startFight,prepRow,...effects});
