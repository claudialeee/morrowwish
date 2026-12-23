// VIP Starbell chimes: guardian bell bests live in the save, and every improvement in a best pays 铃音 once.
const LEGACY="starbell_vip_bells_v1",CLAIM="starbell_vip_bells_claim_v1";
const read=k=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v&&typeof v==="object"?v:null;}catch(_){return null;}};
// Same save identity as vip-wayfinding: journey id plus hero, so a new game in the same slot is a different save.
const saveId=S=>S&&Array.isArray(S.cats)&&S.cats.length?[S.analyticsJourneyId||"",(S.cats.find(c=>c?.protagonist)||S.cats[0])?.uid||""].join("|"):null;
const slotState=id=>{const d=globalThis.State?.getSaveSlot?.(id)?.data;return d?.snapshotVersion===1?d.state:d;};
const maxInto=(to,from)=>{for(const [k,n] of Object.entries(from||{}))if(Number.isInteger(n)&&n>=1&&n<=3&&n>(to[k]||0))to[k]=n;return to;};
export function claimDeviceGuardianBells(){
 try{
  const st=globalThis.State,old=localStorage.getItem(LEGACY);if(old===null||!st?.SAVE_SLOT_IDS)return false;
  let claim=read(CLAIM);
  if(!claim){
   const ids=[st.activeSlot(),...[...st.SAVE_SLOT_IDS].sort((a,b)=>(st.getSaveSlot(b)?.savedAt||0)-(st.getSaveSlot(a)?.savedAt||0))];
   claim={save:ids.map(id=>saveId(slotState(id))).find(Boolean)||null,bells:{}};
  }
  maxInto(claim.bells,read(LEGACY));localStorage.setItem(CLAIM,JSON.stringify(claim));localStorage.removeItem(LEGACY);return true;
 }catch(_){return false;}
}
claimDeviceGuardianBells();
export function chimeState(S=globalThis.State?.S){
 if(!S)return null;
 const c=S.vipChimes;
 if(!c||typeof c!=="object"||c.v!==1)S.vipChimes={v:1,bal:0,total:0,credited:{},memories:[],extra:0};
 else{if(!c.credited||typeof c.credited!=="object")c.credited={};if(!Array.isArray(c.memories))c.memories=[];c.bal=Math.max(0,c.bal|0);c.total=Math.max(0,c.total|0);c.extra=Math.max(0,Math.min(2,c.extra|0));}
 return S.vipChimes;
}
// Pays only the part of `bells` above what this source already paid.
function credit(S,source,bells){
 const c=chimeState(S);if(!c)return 0;
 const gain=Math.max(0,(bells|0)-(c.credited[source]|0));
 if(gain){c.credited[source]=bells|0;c.bal+=gain;c.total+=gain;}
 return gain;
}
function pending(S){
 let gain=0;
 for(const [id,n] of Object.entries(S.vipGuardianBells||{}))gain+=credit(S,"guardian:"+id,n);
 for(const [op,n] of Object.entries(S.vipPuzzleBells||{}))gain+=credit(S,op.startsWith("puzzle:")?op:"puzzle:"+op,n);
 return gain;
}
function guardianBells(S){
 if(!S.vipGuardianBells||typeof S.vipGuardianBells!=="object")S.vipGuardianBells={};
 const claim=read(CLAIM),st=globalThis.State;
 if(claim&&!claim.save&&(claim.save=saveId(S)))try{localStorage.setItem(CLAIM,JSON.stringify(claim));}catch(_){}
 if(claim?.save&&claim.save===saveId(S)){
  maxInto(S.vipGuardianBells,claim.bells);
  // Keep the earmark until the merged record is really saved.
  if(st?.save?.()?.ok)try{localStorage.removeItem(CLAIM);}catch(_){}
 }
 return S.vipGuardianBells;
}
/* story-1 (FUN-CHECK r8, director 09:0xZ c): the first Chimes ever say what they are for, once */export const CHIMES_FOR=Object.freeze([" · 用来听回忆、在长椅疗伤"," · for memories and healing at Gran's bench"]);
const announce=gain=>{if(gain>0){const R=globalThis.State?.S?.vipRpg,first=!!R&&!R.chimesTold;if(first){R.chimesTold=1;try{globalThis.State.save?.();}catch{}}globalThis.__game?.toast?.({zh:"+"+gain+" 铃音"+(first?CHIMES_FOR[0]:""),en:"+"+gain+(gain===1?" chime":" chimes")+(first?CHIMES_FOR[1]:"")});globalThis.dispatchEvent?.(new CustomEvent("starbell-vip-chimes",{detail:{gain}}));}};
export function guardianBest(id){const S=globalThis.State?.S;return S?guardianBells(S)[id]||0:0;}
// Records a guardian result; returns the previous best. Existing bests pay their chimes the first time this runs.
export function recordGuardian(id,count){
 const st=globalThis.State,S=st?.S;if(!S||!id)return 0;
 const all=guardianBells(S),before=all[id]||0;
 if(count>before)all[id]=count;
 const gain=pending(S);if(count>before||gain)st.save?.();
 announce(gain);return before;
}
// Puzzle bests are stored by vip-wayfinding; this pays any improvement.
export function syncChimes(){const st=globalThis.State,S=st?.S;if(!S)return 0;guardianBells(S);const gain=pending(S);if(gain){st.save?.();announce(gain);}return gain;}
// One-off bonus keyed by name, paid at most once per save.
export function bonusChimes(key,n){
 const st=globalThis.State,S=st?.S;if(!S)return 0;
 const c=chimeState(S),before=c.credited["bonus:"+key],gain=credit(S,"bonus:"+key,n);
 if(gain){const r=st.save?.();if(r&&r.ok===false){c.bal-=gain;c.total-=gain;if(before===undefined)delete c.credited["bonus:"+key];else c.credited["bonus:"+key]=before;return 0;}announce(gain);}
 return gain;
}
// Unlocks an Echoes of Before vignette without spending chimes (Mockingtongue gives the first one).
export function grantMemory(id){const st=globalThis.State,S=st?.S,c=chimeState(S);if(!c||c.memories.includes(id))return false;c.memories.push(id);const r=st.save?.();if(r&&r.ok===false){c.memories=c.memories.filter(x=>x!==id);return false;}return true;}
export function spendChimes(n){const st=globalThis.State,S=st?.S,c=chimeState(S);if(!c||c.bal<n)return false;c.bal-=n;const r=st.save?.();if(r&&r.ok===false){c.bal+=n;return false;}return true;}
globalThis.StarbellVipChimes=Object.freeze({guardianBest,recordGuardian,syncChimes,bonusChimes,grantMemory,spendChimes,chimeState});
// Existing bests pay once, including bests earned before chimes existed.
globalThis.addEventListener?.("cat-bond-active-save-changed",()=>queueMicrotask(syncChimes));
queueMicrotask(syncChimes);
