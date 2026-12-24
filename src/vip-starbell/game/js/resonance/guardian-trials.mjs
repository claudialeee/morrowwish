// VIP 守卫试炼 Guardian Trials: a beaten guardian reopens as the same fight with one modifier.
// Today's modifier rotates by local date and guardian; any modifier cleared before can be picked again.
// Trial bests live in State.S.vipTrials and never touch the normal guardian best (vipGuardianBells).
import {bonusChimes,chimeState} from "./vip-chimes.mjs?v=vip-story-45";
import {bossKey} from "./regional-bosses.mjs?v=vip-story-45";
// Used only inside renderTrials (land-requests imports this module too; nothing here runs at load).
import {trialRequests,readout as requestReadout,isClaimed,canClaim,openRequest,speaker} from "./land-requests.mjs?v=vip-story-14g";
export const GUARDIANS=Object.freeze(["harbor","tidecave","forest","forge","sky","library","starfall","mastery"]);
export const GUARDIAN_NAMES=Object.freeze({harbor:["铃舌兽","Belltongue Beast"],tidecave:["仿铃精","Mockingtongue"],forest:["古根巨兽","Ancient Root Beast"],forge:["剪影兽","Shadow Beast"],sky:["裂风幻兽","Riftwind Wyrm"],library:["镜中幻灵","Mirror Wraith"],starfall:["星蚀幻灵","Eclipse Wraith"],mastery:["星轨大师","Orbital Master"]});
// Story scenes whose completion means the guardian was beaten in an older save without a bell record.
const STORY_SCENE={harbor:"harbor:H-04",forest:"forest:R-04",forge:"forge:E-03",sky:"sky:S-03",library:"library:M-02",starfall:"starfall:F-04"};
const NONE=Object.freeze({window:1,pace:1,crackEvery:0,decoy:false,noAlly:false});
// fx.window scales the judged echo window (the 40 ms latency pad is kept); fx.pace speeds the gap between casts.
export const MODIFIERS=Object.freeze({
 swift:{name:["急铃","Swift Bells"],rule:["回响窗口缩短 25%，出招间隔快 15%。","Echo window 25% shorter, casts come 15% faster."],notice:["急铃：回响窗口更短","Swift Bells: tighter echo window"],duel:["判定窗口缩短 25%，节拍快 15%。","Timing window 25% tighter, the beat 15% faster."],fx:Object.freeze({...NONE,window:.75,pace:1/.85})},
 cracked:{name:["裂铃合唱","Cracked Chorus"],rule:["每隔一次出招就是裂铃：不能回响，只能闪避。","Every second cast is a cracked bell: dodge it, no echo."],notice:["裂铃合唱：每两声一裂铃","Cracked Chorus: every 2nd bell cracks"],duel:["每隔一句就有一声裂音：别敲它。","Every second phrase has a Cracked note: don't ring it."],fx:Object.freeze({...NONE,crackEvery:2})},
 mimic:{name:["学舌合唱","Mimic Choir"],rule:["每次出招前都有一声「假铃」。别答，等真的那一声。","A Fake chime before every cast. Skip it, wait for the real one."],notice:["学舌合唱：每次都有假铃","Mimic Choir: a Fake chime every cast"],duel:["每一句都有一声假音：别敲它。","Every phrase has a Fake note: don't ring it."],fx:Object.freeze({...NONE,decoy:true})},
 solo:{name:["独行","No Ally"],rule:["这一战叫不来地区伙伴支援，失手也没人替你挡。","No local ally support this fight, not even after a miss."],notice:["独行：本场没有伙伴支援","No Ally: no support call this fight"],duel:["没人替你挡：再试时失误伤害也不会放轻。","Nobody softens it: misses stay at full damage on a retry."],fx:Object.freeze({...NONE,noAlly:true})}
});
export const MOD_IDS=Object.freeze(Object.keys(MODIFIERS));
const tr=(zh,en)=>globalThis.MorrowwishI18n?.get?.()==="zh"?zh:en;
const pad=n=>String(n).padStart(2,"0");
// Local calendar day, so the rotation turns over at the player's midnight.
export const dateKey=(d=new Date())=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const dayNumber=d=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
export function dailyModifier(id,d=new Date()){const i=GUARDIANS.indexOf(id);return i<0?null:MOD_IDS[(dayNumber(d)+i*3)%MOD_IDS.length];}
// The modifier in play for a battle (neutral outside trials). Read by regional-combat at its hook points.
export const trialMod=b=>MODIFIERS[b?.libraryEncounter?.trial]?.fx||NONE;
// Ring Back (回响对决, the default VIP fight) plays a Trial as a duel: the same rule, read for notes (ring-back opts.rule).
const ringBack=()=>!!globalThis.document?.documentElement?.classList?.contains("sb-duel");
export const ruleText=mod=>MODIFIERS[mod]?(ringBack()?MODIFIERS[mod].duel:MODIFIERS[mod].rule):["",""];
export function duelRule(mod){const m=MODIFIERS[mod];if(!m)return null;const f=m.fx;
 return Object.freeze({window:f.window,pace:f.pace,crackEvery:f.crackEvery,decoy:f.decoy,noMercy:f.noAlly,label:[...m.name],text:[m.name[0]+"："+m.duel[0],m.name[1]+": "+m.duel[1]]});}
export const trialCracked=(b,cycle,base)=>{const n=trialMod(b).crackEvery;return n?cycle%n===n-1:base;};
export const trialDecoy=(b,base)=>trialMod(b).decoy||base;
export function trialState(S=globalThis.State?.S){
 if(!S)return null;const t=S.vipTrials;
 if(!t||typeof t!=="object"||t.v!==1)S.vipTrials={v:1,best:{},seals:0,sealed:{}};
 else{if(!t.best||typeof t.best!=="object")t.best={};if(!t.sealed||typeof t.sealed!=="object")t.sealed={};t.seals=Math.max(0,t.seals|0);}
 return S.vipTrials;
}
const peek=S=>S?.vipTrials?.v===1?S.vipTrials:null;
export const trialBest=(S,id,mod)=>{const n=peek(S)?.best?.[id+":"+mod];return Number.isInteger(n)&&n>=1&&n<=3?n:0;};
export const trialSeals=S=>Math.max(0,peek(S)?.seals|0);
export const clearedMods=(S,id)=>MOD_IDS.filter(m=>trialBest(S,id,m)>0);
// How many guardian+rule Trials this save has cleared (read only; the "Finish a Trial" request).
export const trialsFinished=S=>GUARDIANS.reduce((n,id)=>n+clearedMods(S,id).length,0);
export function beaten(S,id){
 if(!S||!GUARDIANS.includes(id))return false;
 const bells=S.vipGuardianBells?.[id];
 return (Number.isInteger(bells)&&bells>0)||!!S.resonanceExploration?.interactions?.[bossKey(id)]||(!!STORY_SCENE[id]&&(S.resonance?.completed||[]).includes(STORY_SCENE[id]));
}
export const beatenGuardians=S=>GUARDIANS.filter(id=>beaten(S,id));
export const canPick=(S,id,mod,d=new Date())=>!!MODIFIERS[mod]&&(mod===dailyModifier(id,d)||trialBest(S,id,mod)>0);
// Why a trial cannot start right now, or null. Same gates as walking up to an optional guardian, minus the walk.
export function trialBlock(game,id,mod,S=globalThis.State?.S){
 if(!S||!beaten(S,id)||!canPick(S,id,mod))return ["这场试炼还没开放。","This trial isn't open yet."];
 if(game?.scene!=="map")return ["到大地图上才能开始试炼。","Head out to the map to start a trial."];
 if(game.battle)return ["先打完眼前这一战。","Finish the current battle first."];
 if(S.resonanceExploration?.cargo)return ["先把手上的东西送到。","Deliver what you're carrying first."];
 return null;
}
export const trialReady=(game,id,mod)=>!trialBlock(game,id,mod);
// Saves a finished trial; returns the previous best, the new best, seals and chimes paid.
// Chimes: 1 per bell, keyed per guardian, modifier and day, so every day pays again (only the improvement within a day).
// Seals: one per 3-bell clear of a guardian+modifier, at most once per day each.
export function recordTrial(id,mod,count,d=new Date()){
 const st=globalThis.State,S=st?.S,t=trialState(S),day=dateKey(d),key=id+":"+mod;
 if(!t||!GUARDIANS.includes(id)||!MODIFIERS[mod])return {before:0,best:0,seals:0,sealGained:false,chimes:0,mod};
 const before=trialBest(S,id,mod),n=Math.max(1,Math.min(3,count|0));
 if(n>before)t.best[key]=n;
 const sealGained=n===3&&t.sealed[key]!==day;
 if(sealGained){t.seals++;t.sealed[key]=day;}
 if(n>before||sealGained)st.save?.();
 const chimes=bonusChimes("trial:"+id+":"+mod+":"+day,n);
 return {before,best:Math.max(before,n),seals:t.seals,sealGained,chimes,mod};
}
// Spending seals: 1 Trial Seal trades for SEAL_CHIMES 铃音 (the price of one Echo of Before).
// Paid through the bonus ledger, one key per trade ("bonus:seal:<n>", n = S.vipTrials.traded), so it is the same
// chime path as every other reward. bonusChimes saves; if that save fails it takes the chimes back and the seal
// returns here. Seals never go below zero; only the live save can trade.
export const SEAL_CHIMES=3;
export function tradeSeal(S=globalThis.State?.S){
 if(!S||S!==globalThis.State?.S)return 0;
 const t=trialState(S),c=chimeState(S);if(!t||!c||t.seals<1)return 0;
 const had=Object.prototype.hasOwnProperty.call(t,"traded"),was=t.traded;
 let n=Math.max(0,t.traded|0)+1;while(c.credited["bonus:seal:"+n]!==undefined)n++;
 t.seals--;t.traded=n;
 const gain=bonusChimes("seal:"+n,SEAL_CHIMES);
 if(!gain){t.seals++;if(had)t.traded=was;else delete t.traded;}
 return gain;
}
const modName=m=>tr(...MODIFIERS[m].name);
export const trialNotice=mod=>MODIFIERS[mod]?.notice||["守卫试炼","Guardian Trial"];
export const trialTitle=(id,mod)=>["守卫试炼 · "+(GUARDIAN_NAMES[id]?.[0]||"")+" · "+(MODIFIERS[mod]?.name[0]||""),"Guardian Trial · "+(GUARDIAN_NAMES[id]?.[1]||"")+" · "+(MODIFIERS[mod]?.name[1]||"")];
// Prepends the modifier rule to the guardian's usual clue on the prep card.
export const trialClue=(mod,clue)=>MODIFIERS[mod]?[MODIFIERS[mod].name[0]+"："+MODIFIERS[mod].rule[0]+" "+clue[0],MODIFIERS[mod].name[1]+": "+MODIFIERS[mod].rule[1]+" "+clue[1]]:clue;
export const resultTitle=(mod,win)=>win?["试炼通过 · "+MODIFIERS[mod].name[0],"Trial cleared · "+MODIFIERS[mod].name[1]]:["试炼未完成 · "+MODIFIERS[mod].name[0],"Trial not cleared · "+MODIFIERS[mod].name[1]];
export const resultDetail=win=>win?["试炼不发首胜奖励，只认星铃：每只星铃 1 铃音，每天都能再拿。","Trials pay no first-win reward, only bells: 1 chime per bell, again every day."]:["队伍和进度都还在。调整一下再来。","Your team and progress are safe. Adjust and try again."];
// Result card lines: modifier, best for this modifier, seals.
export function resultLines(encounter,S=globalThis.State?.S){
 const id=encounter.bossId,mod=encounter.trial,r=encounter.bells?.trial;if(!MODIFIERS[mod])return [];
 const best=r?.best??trialBest(S,id,mod),seals=r?.seals??trialSeals(S);
 const lines=[tr("试炼 · "+modName(mod)+" · 最佳 "+best+"/3","Trial · "+modName(mod)+" · best "+best+"/3"),tr("试炼印 "+seals+(r?.sealGained?"（+1）":""),"Trial Seals "+seals+(r?.sealGained?" (+1)":""))];
 if(r?.chimes)lines.push(tr("+"+r.chimes+" 铃音","+"+r.chimes+(r.chimes===1?" chime":" chimes")));
 return lines;
}
export function startTrial(id,mod){
 const game=globalThis.__game,why=trialBlock(game,id,mod);
 if(why){game?.toast?.({zh:why[0],en:why[1]});return false;}
 globalThis.ResonanceBook?.close?.();
 const ok=!!globalThis.CatBondRegionalArt?.prepareTrial?.(game,id,mod);
 if(!ok)game?.toast?.({zh:"暂时无法开始试炼。",en:"Can't start the trial right now."});
 return ok;
}
const bellText=n=>"●".repeat(n)+"○".repeat(3-n);
// Bell Score section: one row per beaten guardian with today's modifier, its best and a start button.
// The requests a Trial finishes, with their progress and a text button to the Requests tab.
function renderTrialRequests(host,S,{node,button,tr:t}){
 const rs=trialRequests(S);if(!rs.length)return;
 const box=node("section","rb-dex-entry rb-trial-requests");box.dataset.trialRequests="true";
 box.append(node("strong","",t("相关委托","Related request")));
 for(const r of rs){
  const who=speaker(r.npc),state=isClaimed(r.id,S)?t("已领取","Claimed"):canClaim(r,S)?t("可以领取 · "+r.chimes+" 铃音","Ready to claim · "+r.chimes+(r.chimes===1?" chime":" chimes")):requestReadout(r,S,t);
  const p=node("p","",t(who[0]+"："+r.how[0],who[1]+": "+r.how[1]));const st=node("p","rb-note",state);st.dataset.trialRequest=r.id;
  const acts=node("div","rb-bell-actions"),b=button(t("打开委托","Open Requests"),()=>openRequest(r.id));b.dataset.openRequest=r.id;acts.append(b);
  box.append(p,st,acts);
 }
 host.append(box);
}
export function renderTrials(host,{node,button,stat,tr:t=tr,refresh}){
 const S=globalThis.State?.S;if(!S)return;
 const list=beatenGuardians(S),game=globalThis.__game,head=node("h3","",t("守卫试炼","Guardian Trials"));head.dataset.trialsHead="true";
 host.append(head,node("p","rb-note",t("打败过的守卫会再开一场试炼：同一场战斗，加一条规则，每天轮换。通过过的规则可以随时再选。每只星铃 1 铃音，每天都能再拿；三铃通过得 1 枚试炼印。","Guardians you've beaten reopen as Trials: the same fight with one extra rule that changes daily. Rules you've cleared can be picked any time. 1 chime per bell, again every day; a 3-bell clear earns a Trial Seal.")));
 const wallet=node("div","rb-inventory");wallet.append(stat(t("试炼印","Trial Seals"),trialSeals(S)));host.append(wallet);
 const spend=node("div","rb-bell-actions"),trade=button(t("用 1 枚试炼印换 "+SEAL_CHIMES+" 铃音","Trade 1 Trial Seal for "+SEAL_CHIMES+" chimes"),()=>{
  if(!tradeSeal(S))globalThis.__game?.toast?.({zh:"没能兑换，试炼印和铃音都没变。",en:"Couldn't trade; seals and chimes unchanged."});refresh?.();});
 trade.dataset.tradeSeal="true";trade.disabled=trialSeals(S)<1;spend.append(trade);host.append(spend);
 renderTrialRequests(host,S,{node,button,tr:t});
 if(!list.length){host.append(node("p","rb-note",t("先打败一位守卫，试炼就会出现在这里。","Beat a guardian first and its Trial appears here.")));return;}
 if(game?.scene!=="map")host.append(node("p","rb-note",t("到大地图上才能开始试炼。","Head out to the map to start a trial.")));
 for(const id of list){
  const today=dailyModifier(id),row=node("section","rb-dex-entry rb-trial");row.dataset.trial=id;
  row.append(node("strong","",t(...GUARDIAN_NAMES[id])));
  const best=trialBest(S,id,today);
  const line=node("p","",t("今日规则 · "+MODIFIERS[today].name[0]+"："+ruleText(today)[0],"Today's rule · "+MODIFIERS[today].name[1]+": "+ruleText(today)[1]));
  const score=node("p","rb-note",t("这条规则最佳 ","Best with this rule ")+bellText(best)+" "+best+"/3");score.setAttribute("aria-label",t("这条规则最佳星铃 "+best+"/3","Best bells with this rule: "+best+" of 3"));
  const acts=node("div","rb-bell-actions"),blocked=!!trialBlock(game,id,today);
  const go=button(t("挑战 · "+MODIFIERS[today].name[0],"Start trial · "+MODIFIERS[today].name[1]),()=>startTrial(id,today));go.dataset.trialStart=id+":"+today;go.disabled=blocked;acts.append(go);
  for(const m of clearedMods(S,id).filter(m=>m!==today)){const b=button(t(MODIFIERS[m].name[0]+" · "+bellText(trialBest(S,id,m)),MODIFIERS[m].name[1]+" · "+bellText(trialBest(S,id,m))),()=>startTrial(id,m));b.dataset.trialStart=id+":"+m;b.disabled=blocked;b.setAttribute("aria-label",t("再挑战："+MODIFIERS[m].name[0],"Replay: "+MODIFIERS[m].name[1]));acts.append(b);}
  row.append(line,score,acts);host.append(row);
 }
}
globalThis.StarbellVipTrials=Object.freeze({dailyModifier,trialMod,duelRule,trialBest,trialSeals,beatenGuardians,startTrial});
