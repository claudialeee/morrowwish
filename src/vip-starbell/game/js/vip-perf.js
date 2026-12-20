/* VIP Starbell frame budget: the HUD rewrites the same text and attributes every frame,
   which wakes the translation observer and restyles the battle UI. Skip writes that change nothing. */
(()=>{"use strict";
const skipAttr=n=>n==="class"||n==="title"||n==="hidden"||n==="role"||n==="disabled"||n==="tabindex"||n.startsWith("aria-")||n.startsWith("data-");
const E=Element.prototype,setAttr=E.setAttribute;
E.setAttribute=function(n,v){const k=String(n).toLowerCase();if(skipAttr(k)&&this.getAttribute(k)===String(v))return;return setAttr.call(this,n,v);};
const cls=Object.getOwnPropertyDescriptor(E,"className");
Object.defineProperty(E,"className",{...cls,set(v){if(this.getAttribute("class")===String(v))return;cls.set.call(this,v);}});
const H=HTMLElement.prototype,hid=Object.getOwnPropertyDescriptor(H,"hidden");
Object.defineProperty(H,"hidden",{...hid,set(v){if(hid.get.call(this)===v)return;hid.set.call(this,v);}});
const ttl=Object.getOwnPropertyDescriptor(H,"title");
Object.defineProperty(H,"title",{...ttl,set(v){if(ttl.get.call(this)===String(v))return;ttl.set.call(this,v);}});
const N=Node.prototype,txt=Object.getOwnPropertyDescriptor(N,"textContent");
Object.defineProperty(N,"textContent",{...txt,set(v){const s=v==null?"":String(v);if(this.nodeType===1){const c=this.childNodes;if(c.length===1&&c[0].nodeType===3&&c[0].data===s||c.length===0&&s==="")return;}txt.set.call(this,v);}});
const T=DOMTokenList.prototype,add=T.add,rem=T.remove;
T.add=function(...t){for(const x of t)if(!this.contains(x))return add.apply(this,t);};
T.remove=function(...t){for(const x of t)if(this.contains(x))return rem.apply(this,t);};
// Frame budget: when frames stay slow, canvases render at a lower backing scale (never below .5).
// A drop that does not shorten frames (a 30 Hz display cap, or work that is not fill-bound) is undone and the scale is locked.
const budget={scale:1,ema:16.7,slow:0,fast:0,last:0,raised:false,locked:false,held:false,probe:null,fns:new Set()};
const notify=()=>{for(const fn of budget.fns)try{fn(budget.scale)}catch(e){console.warn(e)}};
const tick=t=>{const d=t-budget.last;budget.last=t;if(d>0&&d<200&&!document.hidden){
 const pr=budget.probe;if(pr){if((pr.skip-=d)<=0){pr.sum+=d;pr.n++;}if(pr.n>=45){budget.probe=null;if(pr.sum/pr.n>pr.before*.9){budget.scale=pr.from;budget.locked=budget.held=true;notify();}}}
 budget.ema+=(d-budget.ema)*.1;
 if(budget.ema>24){budget.slow+=d;budget.fast=0;}else if(budget.ema<18){budget.fast+=d;budget.slow=0;}else budget.slow=budget.fast=0;
 if(budget.slow>1500&&budget.scale>.5&&!budget.held&&!budget.probe){budget.probe={from:budget.scale,before:budget.ema,skip:300,sum:0,n:0};budget.scale=Math.max(.5,Math.round(budget.scale*80)/100);budget.slow=0;budget.ema=16.7;if(budget.raised)budget.locked=true;notify();}
 else if(budget.fast>8000&&budget.scale<1&&!budget.locked){budget.scale=Math.min(1,Math.round(budget.scale/.008)/100);budget.fast=0;budget.raised=true;notify();}}
 requestAnimationFrame(tick);};
requestAnimationFrame(tick);
window.VipFrameBudget={get scale(){return budget.scale},on(fn){budget.fns.add(fn)}};
})();
