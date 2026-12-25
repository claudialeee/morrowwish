/* VIP Starbell human pace (SPEC-human-pace.md section A, 2026-12-24).
 * One shared clock for every text path:
 * - rt(text): how long self-hiding text stays (A3): zh max(2.5 s, 1 s + chars/6 s), en max(2.5 s, 1 s + words/3 s).
 * - mark(key)/ready(key): a tap in the first 0.5 s after a line or card appears does not count (A2).
 * - closed()/wait()/after(fn): nothing new pops up in the first 0.6 s after a dialogue closes (A5).
 * - storyOpen(): story dialogue, a story page or a cinematic is on screen, so gameplay holds (A4). */
(function(){
  'use strict';
  const GUARD=500,AFTER=600;
  const now=()=>(window.performance&&performance.now)?performance.now():Date.now();
  const clock=()=>window.StarbellGamePix?.clock||window;
  const lang=()=>{const a=window.MorrowwishI18n?.get?.();if(a==='zh'||a==='en')return a;return String(document.documentElement.lang||'en').toLowerCase().startsWith('zh')?'zh':'en';};
  const pick=(msg,k)=>{if(msg&&typeof msg==='object'&&('zh' in msg||'en' in msg))return String(k==='zh'?(msg.zh??msg.en??''):(msg.en??msg.zh??''));return String(msg??'');};
  function rt(msg,k){
    k=k||lang();const t=pick(msg,k).replace(/\s+/g,' ').trim();
    if(!t)return 2500;
    if(k==='zh'){const chars=[...t.replace(/[\s\p{P}\p{S}]/gu,'')].length;return Math.max(2500,Math.round(1000+chars/6*1000));}
    const words=t.split(' ').filter(w=>/[\p{L}\p{N}]/u.test(w)).length;return Math.max(2500,Math.round(1000+words/3*1000));
  }
  const marks=new Map(),slot={id:null,until:0};let lastClose=-1e9;
  const P={
    GUARD,AFTER,now,lang,pick,rt,
    mark(key){marks.set(key,now());return key;},
    ready(key){const at=marks.get(key);return at==null||now()-at>=GUARD;},
    age(key){const at=marks.get(key);return at==null?Infinity:now()-at;},
    closed(){lastClose=now();},
    wait(){return Math.max(0,Math.ceil(AFTER-(now()-lastClose)));},
    after(fn,minMs=0){const w=Math.max(P.wait(),minMs|0);if(w>0)clock().setTimeout(fn,w);else fn();},
    /* A6: one transient text slot (toast, battle line, banner, word callout). claim(id,ms) takes it for ms if it is free
       or already held by id; busy() is the time left; release(id) frees it early only for its holder. */
    claim(id,ms){const t=now();if(slot.id&&slot.id!==id&&slot.until>t)return false;slot.id=id;slot.until=t+Math.max(0,ms|0);return true;},
    busy(){return Math.max(0,slot.until-now());},
    holder(){return slot.until>now()?slot.id:null;},
    release(id){if(slot.id===id){slot.id=null;slot.until=0;}},
    storyOpen(){
      return [...document.querySelectorAll('.res-host,.cb-story-overlay.is-visible,.res-dialogue[aria-modal="true"],.cbcp-root:not([data-ready="false"])')]
        .some(el=>!el.hidden&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none');
    }
  };
  window.SBPace=P;
})();
