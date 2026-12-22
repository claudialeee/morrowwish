/* The Long Way Round (绕远路): saves. The progress (journal, gear, fog, people, postcards) persists between days;
   the current day state is saved after every action so a reload resumes exactly where you were.
   Plain browser script; also loadable in node (storage calls are guarded). */
var LongWayMetaApi=(()=>{'use strict';
const PROGRESS_KEY='tt-longway-progress-v1',DAY_KEY='tt-longway-day-v1';
// The shared world seed: weather and tides for day N are the same for every player.
const SEED=20261221;
// Web Storage is only ever called through getItem/setItem/removeItem, so the VIP storage guard sees every key.
const hasStore=()=>{try{return typeof localStorage!=='undefined'}catch(_){return false}};
function read(key){if(!hasStore())return null;try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):null}catch(_){return null}}
function write(key,value){if(!hasStore())return false;try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}}
function remove(key){if(!hasStore())return;try{localStorage.removeItem(key)}catch(_){}}
const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function validProgress(p){return isObj(p)&&Number.isFinite(p.dayIndex)&&p.dayIndex>=0&&typeof p.fog==='string'&&Array.isArray(p.gear)&&isObj(p.moments)}
function load(){const p=read(PROGRESS_KEY);return validProgress(p)?p:null}
function save(progress){return validProgress(progress)?write(PROGRESS_KEY,progress):false}
// A saved day only resumes if it belongs to the progress' current day.
function loadDay(progress){
  const s=read(DAY_KEY);
  if(!isObj(s)||typeof s.phase!=='string'||!isObj(s.ctx)||!Array.isArray(s.route))return null;
  if(progress&&Number.isFinite(progress.dayIndex)&&Number.isFinite(s.ctx.dayIndex)&&s.ctx.dayIndex!==progress.dayIndex)return null;
  return s;
}
function saveDay(day){return isObj(day)&&isObj(day.ctx)?write(DAY_KEY,day):false}
function clearDay(){remove(DAY_KEY)}
function reset(){remove(DAY_KEY);remove(PROGRESS_KEY)}
function seed(){return SEED}
return {load,save,loadDay,saveDay,clearDay,reset,seed,validProgress,keys:{progress:PROGRESS_KEY,day:DAY_KEY}};
})();
(typeof window!=="undefined"?window:globalThis).LongWayMeta=LongWayMetaApi;
