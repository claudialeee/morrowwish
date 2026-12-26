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
  /* the text keeper (see keep below) */
  const kept=new Map(),ledger=[];let timer=0,lastInput=-1e9;
  /* PA ruling (pace-starbell-5): a cast panel for a fight that has just ended describes a state that no longer exists; it is
     state-ended, not short, only when the fight-over transition (fightEnd, stamped at endBattle while battle.done) came after the
     panel was set and at or before it left the screen, within 1 s. A panel cut with no fight end is still short. */
  const fe={at:-1e9,result:'',b:null};
  const shown=el=>{if(!el||!el.isConnected)return false;
    if(el.checkVisibility){if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true,contentVisibilityAuto:true}))return false;}
    else if(typeof getComputedStyle==='function'){const cs=getComputedStyle(el)||{};if(cs.visibility==='hidden'||cs.display==='none'||el.hidden)return false;}
    if(el.style&&el.style.opacity==='0')return false;if(typeof el.getBoundingClientRect!=='function')return true;/* a bare test page */
    const r=el.getBoundingClientRect(),H=window.innerHeight||1e9,Wd=window.innerWidth||1e9;if(r.width<2||r.height<2||r.bottom<=0||r.right<=0||r.top>=H||r.left>=Wd)return false;
    let o=1;for(let n=el;n&&n.nodeType===1;n=n.parentElement){const op=parseFloat(getComputedStyle(n).opacity);o*=isNaN(op)?1:op;if(o<.5)return false;}return true;};
  const rec=(e,end)=>{const input=e.input||lastInput>=e.at;
    const ended=(e.slot==='castpanel'||e.slot==='finale')/* PA ruling 20:3xZ: finale warnings (finwarn) take the same stamp test */&&e.goneAt!=null&&fe.at>=e.at&&fe.at<=e.goneAt&&e.goneAt-fe.at<=1000?{result:fe.result,at:Math.round(fe.at),goneAt:Math.round(e.goneAt)}:null;
    return {slot:e.slot,text:e.text,need:e.need,seen:Math.round(e.seen),carried:Math.round(e.carried),prompt:e.prompt,input,end,
    short:!e.state&&!ended&&!e.resolved&&e.seen>0&&e.seen+e.carried<e.need-60&&!(e.prompt&&input),state:!!e.state,fightEnd:ended,resolved:!!e.resolved};};/* PA ruling: a state slot follows live state and is never short */
  const fin=(e,end)=>{if(e.text&&(e.seen>0||end==='replaced'))ledger.push(rec(e,end));if(ledger.length>400)ledger.shift();};
  const layer=()=>{let d=document.getElementById('sb-carry');if(!d){d=document.createElement('div');d.id='sb-carry';d.setAttribute('aria-hidden','true');/* the original was already announced */
    d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483000';document.body.appendChild(d);}return d;};
  /* a read-in-part text that a scene change took away is shown again, as it looked, for the time it is still owed;
     if the original comes back first (a HUD hidden for a moment), the copy goes at once and the time it did not use is owed again */
  const carry=e=>{const left=Math.max(0,e.need-e.seen-e.carried);if(left<=0||e.carry||!e.box||!document.body)return;
    const c=document.createElement('div');c.className='sb-carried';c.dataset.slot=e.slot;c.textContent=e.text;const b=e.box,st=e.style||{};
    c.style.cssText='position:fixed;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;overflow:hidden;'
      +'left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;min-height:'+b.h+'px;color:'+st.color+';background:'+st.bg+';padding:'+st.pad+';border-radius:'+st.rad+';box-shadow:'+st.sh+';opacity:1';
    if(st.font)c.style.font=st.font;else c.style.font='700 14px system-ui,sans-serif';
    if(!st.bg||/transparent|rgba\([^)]*,\s*0\)$/.test(st.bg))c.style.background='rgba(252,249,240,.92)';
    layer().appendChild(c);e.carried+=left;const k={c,at:now(),left};k.t=setTimeout(()=>{c.style.transition='opacity .3s';c.style.opacity='0';setTimeout(()=>c.remove(),320);if(e.carry===k)e.carry=null;},left);e.carry=k;};
  const uncarry=e=>{const k=e.carry;if(!k)return;e.carry=null;clearTimeout(k.t);k.c.remove();e.carried=Math.max(0,e.carried-Math.max(0,k.left-(now()-k.at)));};
  function tick(){const t=now();
    for(const e of [...kept.values()]){const dt=Math.min(200,t-e.last);e.last=t;const el=e.el,text=String(el.textContent||'');
      if(el.isConnected&&text!==e.text){uncarry(e);fin(e,'replaced');/* review 2 #2: what the copy really used is logged */if(!text){kept.delete(el);continue;}e.text=text;e.need=Math.max(e.min,rt(text));e.seen=0;e.carried=0;e.input=false;e.at=t;e.vis=false;}
      const v=shown(el);
      if(v){if(e.carry)uncarry(e);if(e.vis)e.seen+=dt;e.vis=true;e.goneAt=null;if(lastInput>=e.at)e.input=true;
        if(typeof el.getBoundingClientRect==='function'){const r=el.getBoundingClientRect(),cs=getComputedStyle(el);e.box={x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)};
        e.style={font:cs.font,color:cs.color,bg:cs.backgroundColor,pad:cs.padding,rad:cs.borderRadius,sh:cs.boxShadow};}}
      else{if(e.vis)e.goneAt=t;e.vis=false;}/* when it left the screen (PA fight-end ruling) */
      const owed=e.need-e.seen-e.carried,answered=e.prompt&&(e.input||lastInput>=e.at);
      if(!el.isConnected){kept.delete(el);if(owed>0&&e.seen>0&&!answered&&e.hide!=='pause')carry(e);fin(e,'removed');continue;}/* review 2 #5: a HUD label removed with its fight (battle end) is not carried onto the win screen */
      /* hidden while still on the page: unread text waits (its clock is paused); read-in-part text is carried over at once,
         except a HUD slot (finale warning, cast panel, forge objective), which a cinematic hides and shows again: it pauses */
      if(!v&&owed>0&&e.seen>0&&!answered&&e.hide!=='pause')carry(e);
      if(owed<=0&&!v&&!e.carry&&t-e.at>500){fin(e,'read');kept.delete(el);}}
  }
  const loop=()=>{timer=0;tick();if(kept.size)timer=setTimeout(loop,50);};
  const run=()=>{if(!timer)timer=setTimeout(loop,50);};
  try{for(const ev of ['pointerdown','keydown','touchstart'])addEventListener(ev,()=>{lastInput=now();},{capture:true,passive:true});}catch{}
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
    /* scorer B pace r3 + PA structural ruling: ONE keeper for every self-hiding text slot (toast, centre line, lunge banner,
       finale warning, cast panel, forge objective). keep(el,{slot,min,prompt}) times the text on el by the time it is really
       on screen (connected, not hidden, opacity >= .5, non-zero box): a text added while a panel or a scene change hides it
       waits, unread, and starts its clock when it shows. left(el) is the reading time still owed; owners wait on it
       (whenRead) before they fade, replace or close. If the text is removed or hidden after it has been read in part
       (a scene change, a duel start, a battle end), the keeper carries a copy over in its own top layer for the time left,
       so no line is cut. Every text is logged (textLog) with its need and on-screen time; a prompt (a live warning that
       waits for the player) may end early only on an input made while it was up. */
    keep(el,o){if(!el)return el;o=o||{};const text=String(el.textContent||''),had=kept.get(el);
      if(had&&had.text!==text){uncarry(had);fin(had,'replaced');}/* review r3 #1: the old line is logged as it was (prompt, input) before the new one is set */
      if(!text){if(had)kept.delete(el);return el;}
      const e=had&&had.text===text?had:{el,seen:0,input:false,carried:0,text,at:now(),last:now(),vis:false};
      e.slot=o.slot||e.slot||'text';e.prompt=!!o.prompt;e.state=!!o.state;e.min=o.min|0;e.hide=o.hide||(/^(finale|castpanel|forgeobj|poise)$/.test(e.slot)?'pause':'carry');
      e.need=Math.max(e.min,rt(text));kept.set(el,e);run();return el;},/* calling it again with the same text (each frame) changes nothing */
    /* scorer B pace r4 (class: a HUD label that mirrors live game state flips as fast as the state does): label(el,text,o)
       sets a state label only once the label on screen has had its reading time; until then it returns false and the
       caller (which paints every frame) tries again, so a label never flickers. o.now forces it (the fight is over). */
    label(el,text,o){if(!el)return false;text=String(text??'');if(el.textContent===text){if(text)P.keep(el,o);return true;}
      /* a label nobody can see right now (bar hidden, cinematic) changes freely: no reader loses a word */
      if(!shown(el)){const e=kept.get(el);if(e){uncarry(e);kept.delete(el);}el.textContent=text;if(text)P.keep(el,o);return true;}
      if(!(o&&o.now)&&el.textContent&&P.left(el)>0)return false;el.textContent=text;if(text)P.keep(el,o);return true;},
    /* pace r4 (scan: a line cut at battle end came back 240 ms later): carry every read-in-part text at once, before a
       scene change hides it, instead of on the keeper's next 50 ms tick (which a long battle-end task can delay) */
    carryNow(){/* gate r5b (T20 castpanel 0-41 ms): no tick here, so a label set earlier in this same task (never painted) is not counted as seen; lines are carried as of the last tick */for(const e of kept.values()){if(!e.vis||e.hide==='pause'||e.slot==='toast')continue;/* review r5 #2: a toast is not in the fight UI and stays on screen; copying it would count its time twice */const owed=e.need-e.seen-e.carried,ans=e.prompt&&(e.input||lastInput>=e.at);if(owed>0&&e.seen>0&&!ans)carry(e);}},
    /* pace r6: a fight warning whose cast was cancelled is replaced by a resolution line (held for its own reading time); the warning is logged resolved, not short */
    resolved(el){const e=el&&kept.get(el);if(e)e.resolved=true;},
    fightEnd(b){if(!b||!b.done||b===fe.b)return;fe.b=b;fe.at=now();fe.result=String(b.result||'over');},/* the fight-over transition, once per battle */
    seen(el){const e=el&&kept.get(el);return e?e.seen:0;},
    left(el){const e=el&&kept.get(el);if(!e)return 0;return Math.max(0,e.need-e.seen-e.carried);},
    shown(el){return shown(el);},
    whenRead(el,fn,poll){const t=()=>{if(el.isConnected&&P.left(el)>0)return void setTimeout(t,poll||80);fn();};t();},/* real time: a reader's clock never pauses */
    drop(el){if(!el)return;const e=kept.get(el);if(e)tick();el.remove();if(e)tick();},
    input(){lastInput=now();},/* a tap or key (the page listener below calls it) */
    textLog(all){const out=ledger.slice();if(all)for(const e of kept.values())out.push(rec(e,'live'));return out;},
    storyOpen(){
      return [...document.querySelectorAll('.res-host,.cb-story-overlay.is-visible,.res-dialogue[aria-modal="true"],.cbcp-root:not([data-ready="false"])')]
        .some(el=>!el.hidden&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none');
    }
  };
  window.SBPace=P;
})();
