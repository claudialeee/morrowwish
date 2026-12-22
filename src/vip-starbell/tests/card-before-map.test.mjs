// starbell-9b fix 1 (director 19:30Z): the win card is on screen in the same task that hands the scene to the map,
// with no input and no timer, on every fight-end path. Stub DOM, the real win-card install(); timers are held, never run.
import assert from 'node:assert/strict';
class El{constructor(tag,doc){this.tagName=String(tag).toUpperCase();this.doc=doc;this.children=[];this.parent=null;this.attrs={};this.dataset={};this.style={};this._cls=new Set();this.textContent="";this.id="";
 const self=this;this.classList={add:(...c)=>c.forEach(x=>self._cls.add(x)),remove:(...c)=>c.forEach(x=>self._cls.delete(x)),contains:c=>self._cls.has(c),toggle:(c,on)=>{const v=on===undefined?!self._cls.has(c):!!on;v?self._cls.add(c):self._cls.delete(c);return v;}};}
 set className(v){this._cls=new Set(String(v).split(/\s+/).filter(Boolean));}get className(){return [...this._cls].join(" ");}
 append(...k){for(const c of k){if(typeof c==="string")continue;c.remove?.();c.parent=this;this.children.push(c);}if(this.doc._mo)this.doc._mo();}
 prepend(...k){this.append(...k);}before(...k){const p=this.parent;if(!p)return;for(const c of k){c.remove?.();c.parent=p;p.children.splice(p.children.indexOf(this),0,c);}}after(...k){this.before(...k);}
 remove(){if(!this.parent)return;const p=this.parent;p.children.splice(p.children.indexOf(this),1);this.parent=null;}
 get isConnected(){let e=this;while(e.parent)e=e.parent;return e===this.doc.root;}get firstChild(){return this.children[0]||null;}get parentElement(){return this.parent;}
 setAttribute(k,v){this.attrs[k]=String(v);}getAttribute(k){return this.attrs[k]??null;}removeAttribute(k){delete this.attrs[k];}addEventListener(){}focus(){}closest(){return null;}
 *walk(){for(const c of this.children){yield c;yield* c.walk();}}
 match(sel){return sel.split(",").some(s=>{s=s.trim();if(s.startsWith("#"))return this.id===s.slice(1).split(/[ .]/)[0];if(s.startsWith("."))return this._cls.has(s.slice(1).split(/[ .:]/)[0]);return this.tagName===s.toUpperCase();});}
 querySelector(sel){for(const e of this.walk())if(e.match(sel))return e;return null;}querySelectorAll(sel){return [...this.walk()].filter(e=>e.match(sel));}
}
function setup(){
 const doc={_mo:null,createElement:t=>new El(t,doc),addEventListener(){},querySelector:s=>doc.root.querySelector(s),querySelectorAll:s=>doc.root.querySelectorAll(s),getElementById:id=>{for(const e of doc.root.walk())if(e.id===id)return e;return null;}};
 doc.root=new El("html",doc);doc.head=new El("head",doc);doc.body=new El("body",doc);doc.root.append(doc.head,doc.body);doc.documentElement={lang:"zh"};
 const panel=new El("div",doc);panel.id="panel";doc.body.append(panel);
 const timers=[],observers=[];
 class MO{constructor(fn){this.fn=fn;observers.push(this);}observe(){}disconnect(){}}
 const S={cats:[{protagonist:true,level:2,xp:5,uid:"me"}],vipRpg:{v:1,firstWin:1,wild:1},resonance:{completed:[]}};
 class CaptureBattle{finish(w){this.done=true;this.result=w?"win":"lose";}}
 class Game{constructor(){this.scene="map";this.battle=null;}startBattle(){this.battle=new CaptureBattle();this.scene="battle";return this.battle;}}
 const win={document:doc,location:{search:""},MutationObserver:MO,performance:{now:()=>1000},setTimeout:(f,ms)=>{timers.push({f,ms});return timers.length;},clearTimeout(){},
  requestAnimationFrame:()=>0,addEventListener(){},dispatchEvent(){},CustomEvent:class{},localStorage:{getItem:()=>null,setItem(){}},State:{S,save:()=>({ok:true}),xpToNext:l=>20+l*l*8},Battle:{CaptureBattle},Game};
 doc.defaultView={setInterval:()=>0,clearInterval(){}};/* the card's goal sync interval is held too */
 globalThis.requestAnimationFrame=()=>0;globalThis.State=win.State;
 return {win,doc,panel,timers,fire:()=>observers.forEach(o=>o.fn([]))};
}
const W=await import('../game/js/rpg/win-card.mjs');
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const card=doc=>doc.getElementById("sb-rpg-card");
// Every way a won fight ends calls CaptureBattle.finish(true); the kill source (Ultimate, basic, partner, skill) never reaches the card code.
for(const path of ["ultimate","basic","partner"]){
 check('guardian win by '+path+': the card is up in the same task as the map, no timer run',()=>{const {win,doc}=setup();W.install(win);const g=new win.Game();win.__game=g;const b=g.startBattle();b.libraryEncounter={region:"harbor"};b.regionalCombat={region:"harbor"};b._killedBy=path;
  b.finish(true);/* the regional result hands the scene to the map, then folds its result in, in one task (regional-combat.mjs) */g.battle=null;g.scene="map";const ok=win.StarbellWinCard.fold({title:"铃舌兽已消散",reward:"",lines:[]});
  assert.equal(ok,true);assert.ok(card(doc),'no card in the same task as the map');});
 check('wild win by '+path+': the capture panel folds and the card is up the moment the panel closes',()=>{const {win,doc,panel,fire}=setup();W.install(win);const g=new win.Game();win.__game=g;const b=g.startBattle();b._vipWild=2;b._killedBy=path;
  b.finish(true);g.battle=null;g.scene="map";panel.classList.add("open");fire();panel.classList.remove("open");fire();assert.ok(card(doc),'no card when the result panel closed');});
}
check('the fold lands while the old fight is still the scene: the card waits for the map, it is never dropped',()=>{const {win,doc,timers}=setup();W.install(win);const g=new win.Game();win.__game=g;const b=g.startBattle();b.libraryEncounter={region:"harbor"};b.regionalCombat={region:"harbor"};
 b.finish(true);win.StarbellWinCard.fold({title:"x",reward:"",lines:[]});assert.equal(card(doc),null,'never over the live fight');g.battle=null;g.scene="map";const t=timers.filter(x=>x.ms===50).pop();assert.ok(t,"a retry is queued");t.f();assert.ok(card(doc),'the card shows once the map is up');});
check('flee or loss: no win card (the loss panel names the cause, rule H1)',()=>{const {win,doc,panel,fire}=setup();W.install(win);const g=new win.Game();win.__game=g;const b=g.startBattle();b._vipWild=3;b._voluntaryFlee=true;
 b.finish(false);g.battle=null;g.scene="map";panel.classList.add("open");fire();panel.classList.remove("open");fire();assert.equal(card(doc),null);});
console.log('card-before-map: '+n+' passed'+(bad.length?', '+bad.length+' failed:\n - '+bad.join('\n - '):''));if(bad.length)process.exit(1);
