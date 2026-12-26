// VIP Starbell morning letters, delivery (story build). The garden is where a letter is found: on entering it (or loading a save
// that is in it), the letter due today opens once the screen is quiet; it is marked read only when it is closed. Chapter ends are
// stamped with the local date, so the next letter comes on a later morning. The title's daily line reads the last record saved here.
// L6 opens in the story at F-05 (win-card, before the chapter 6 card); a save that closed the page before reading it gets it here
// the next time the garden opens, until the finale starts.
import {stamp,due,compose,showLetter,markOpened,letterOf,has,titleRecord,titleLine,LETTER_KEY,dayKey} from "./morning-letters.mjs?v=vip-letters-1";
const W=globalThis;
const save=()=>{try{W.State?.save?.();}catch{}};
export function record(S){/* review r1 #1: only a loaded save writes the title record; the title screen's default state has no story */if(!S||!S.gameStarted)return;/* a started save with no story yet clears the line (review r2 #6) */try{const r=S.resonance?.completed?.length?titleRecord(S):{up:false};if(r)W.localStorage?.setItem(LETTER_KEY,JSON.stringify(r));}catch{}}
// The title's letter line (zh/en string) for the last played save, or null.
export function titleText(en,today=dayKey()){let rec=null;try{rec=JSON.parse(W.localStorage?.getItem(LETTER_KEY)||"null");}catch{}const t=titleLine(rec,today);return t?(en?t[1]:t[0]):null;}
const heard=S=>Array.isArray(S?.vipChimes?.memories)?S.vipChimes.memories.filter(x=>typeof x==="string"):[];
const shown=d=>!!d&&!d.hidden&&d.getClientRects().length>0&&getComputedStyle(d).visibility!=="hidden";
function busy(doc){const g=W.__game;if(g?.scene!=="yard"||g?.battle||g?.worldDialogueOpen?.())return true;
 if(doc.getElementById("sb-letter")||doc.getElementById("cb-traveler-encounter")||doc.getElementById("sb-rpg-card")||doc.querySelector(".cb-story-overlay.is-visible"))return true;
 if(shown(doc.getElementById("intro"))||shown(doc.getElementById("cb-player-first-intro")))return true;
 return [...doc.querySelectorAll("#panel.open,[aria-modal=\"true\"]")].some(shown);}
// What the garden hands over now: L6 if the story passed F-05 without it (before the finale), else the morning letter due.
export function pending(S,today=dayKey()){const done=S?.resonance?.completed;if(Array.isArray(done)&&done.includes("starfall:F-05")&&!done.includes("finale:B-01")&&!has(S,"L6")&&!S?.vipRpg?.l6Card)return {id:"L6"};/* with l6Card set, win-card owns L6 and the chapter 6 card after it */return due(S,today);}
let timer=0;
function deliver(tries=0){if(timer||typeof document==="undefined")return;timer=W.setTimeout(()=>{timer=0;const S=W.State?.S;if(!S||W.__game?.scene!=="yard")return;
 if(stamp(S))save();record(S);const d=pending(S);if(!d)return;
 if(busy(document)||(W.SBPace?.wait?.()||0)>0){if(tries<150)deliver(tries+1);return;}
 const c=d.id==="L6"?letterOf("L6"):compose(S,d,heard(S));if(!c)return;
 showLetter(document,c,()=>{if(W.State?.S!==S)return;markOpened(S,c);save();record(S);});},Math.max(700,W.SBPace?.wait?.()||0));}
function install(){
 W.addEventListener("cat-bond-garden-entered",()=>deliver());
 W.addEventListener("cat-bond-active-save-changed",()=>{document.getElementById("sb-letter")?.remove();deliver();});
 W.addEventListener("cat-bond-resonance-changed",()=>{const S=W.State?.S;if(!S?.resonance)return;if(stamp(S))save();record(S);if(W.__game?.scene==="yard")deliver();/* review r1 #11: a letter that gave up waiting re-arms on the next story change in the garden */});
 const S=W.State?.S;if(S?.gameStarted){if(stamp(S))save();record(S);}deliver();
 W.dispatchEvent(new Event("sb-letter-title"));}
W.SBLetterTitle=titleText;
if(typeof document!=="undefined"){if(document.readyState==="complete")install();else document.addEventListener("DOMContentLoaded",install,{once:true});}
