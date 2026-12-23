// Shared screen-aware map affordances. Geometry stays in the 960 x 540 world.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(Math.max(lo,hi),v));
export function markerMetrics(width,zoom=1,W=960){
 const scale=Math.max(.1,width/W*zoom);
 const r=19/scale,hit=22/scale,font=15/scale;
 return {r,hit,font,h:font+12,scale};
}
const overlaps=(a,b,p=3)=>a.x<b.x+b.w+p&&a.x+a.w+p>b.x&&a.y<b.y+b.h+p&&a.y+a.h+p>b.y;
export function layoutMarkerLabels(items,metrics,measure,W=960,H=540,avoid=[]){
 const {r:baseR,font:baseFont,scale}=metrics,icons=[],placed=[];
 const unit=1/scale;
 const size=m=>({r:(m.main?20:m.secondary?14:16)*unit,font:(m.main?18:m.secondary?13.5:15)*unit});
 const iconRect=(x,y,r)=>({x:x-r,y:y-r,w:2*r,h:2*r});
 // Keep interactive art off painted faces. A moved marker retains its true
 // interaction target and a short visual tether to the original location.
 const positioned=items.map(m=>{
  const {r}=size(m);
  if(m.k==="npc"){
   // Match the opening Luna speech marker: one 44 CSS-pixel cream bubble,
   // not a separate icon and label. Reserve the full pill plus its tail.
   const compact=scale<.5,unit=1/scale,bh=(m.main?45:m.secondary?33:38)*unit,fs=(m.main?18:m.secondary?13.5:15)*unit;
   const bw=Math.min(W-8,Math.max((m.main?84:m.secondary?52:66)*unit,measure(m.t,fs)+(m.main?42:m.secondary?26:36)*unit));
   const tail=5*unit, step=bh+tail+6*unit;
   const rectAt=(x,y)=>({x:clamp(x-bw/2,4,W-bw-4),y:clamp(y-bh/2,4,H-bh-tail-4),w:bw,h:bh});
   const candidates=[];
   // starbell-8 item 1 (stranger F ad7f921e): a talk bubble stays pinned to its sprite. It only tries spots on or above the NPC,
   // close to it, so it never jumps below or across the map; when all are taken it overlaps on the sprite instead of floating away.
   for(let i=0;i<3;i++){const d=i*step;for(const dx of [0,bw/2+8*unit,-bw/2-8*unit])candidates.push(rectAt(m.x+dx,m.y-d));}
   const occupied=[...avoid,...icons],withTail=q=>m.main?{x:q.x-4*unit,y:q.y-21*unit,w:q.w+8*unit,h:q.h+tail+25*unit}:({...q,h:q.h+tail});
   const free=candidates.find(q=>!occupied.some(b=>overlaps(withTail(q),b,1)));if(!free&&m.optional)return null;
   const rect=free||candidates.reduce(/* review 8a r1 #3: least overlap among the pinned spots */(best,q)=>{const score=a=>occupied.reduce((n,b)=>n+Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h+tail,b.y+b.h)-Math.max(a.y,b.y)),0);return score(q)<score(best)?q:best;});
   icons.push(withTail(rect));
   return {...m,x:rect.x+rect.w/2,y:rect.y+rect.h/2,origin:[m.x,m.y],bubble:rect,bubbleFont:fs};
  }
  const offsets=[[0,0],[0,-2*r-6],[2*r+6,0],[-2*r-6,0],[0,2*r+6],[2*r+6,-2*r-6],[-2*r-6,-2*r-6],[2*r+6,2*r+6],[-2*r-6,2*r+6]];
  const points=offsets.map(([dx,dy])=>[clamp(m.x+dx,r+3,W-r-3),clamp(m.y+dy,r+3,H-r-3)]);
  const free=points.find(([x,y])=>![...avoid,...icons].some(b=>overlaps(iconRect(x,y,r),b,1)));if(!free&&m.optional)return null;const p=free||points[0];
  icons.push(iconRect(...p,r));
  return {...m,x:p[0],y:p[1],origin:[m.x,m.y]};
 });
 return positioned.filter(Boolean).map(m=>{
  const {r,font}=size(m),h=font+(m.main?12:7)*unit;
  if(m.bubble)return {...m,rect:m.bubble,r:Math.min(r,m.bubble.h/2),hit:metrics.hit};
  const w=Math.min(W-8, (m.main?300:210)*unit,Math.max((m.main?64:36)*unit,measure(m.t,font)+(m.main?20:10)*unit)),cx=clamp(m.x-w/2,4,W-w-4),c=[];
  for(let i=0;i<5;i++){const d=r+7+i*(h+5);c.push([cx,m.y-d-h],[cx,m.y+d+(m.labelDy||0)],[clamp(m.x+r+8+i*18,4,W-w-4),m.y-h/2+i*(h+4)],[clamp(m.x-r-8-w-i*18,4,W-w-4),m.y-h/2-i*(h+4)]);}
  const candidates=c.map(([x,y])=>({x,y,w,h}));
  // Reserve space for the primary objective before secondary labels. If the
  // local slots are busy, try the wider map rather than hiding a discovery.
  for(let y=4;y+h<=H-4;y+=h+4*unit)for(let x=4;x+w<=W-4;x+=w+4*unit)candidates.push({x,y,w,h});
  const rect=candidates.find(q=>q.y>=4&&q.y+h<=H-4&&![...icons,...avoid,...placed].some(b=>overlaps(q,b)));
  if(rect)placed.push(rect);
  return {...m,rect:rect||null,r,hit:Math.max(r,metrics.hit),labelFont:font};
 });
}
export function pickMarker(items,x,y){
 // A visible icon always wins; then a visible label; finally the nearest
 // enlarged touch region. Blank space remains ordinary movement input.
 const nearby=items.map(m=>({m,d:Math.hypot(x-m.x,y-m.y)})).sort((a,b)=>a.d-b.d);
 const icon=nearby.find(({m,d})=>!m.bubble&&d<=m.r);
 if(icon)return icon.m;
 // An NPC bubble answers over at least 44 CSS px each way (2 x hit), even the smaller secondary bubbles.
 const within=m=>{const r=m.rect,px=m.bubble?Math.max(0,(m.hit||0)-r.w/2):0,py=m.bubble?Math.max(0,(m.hit||0)-r.h/2):0;return x>=r.x-px&&x<=r.x+r.w+px&&y>=r.y-py&&y<=r.y+r.h+py;};
 // The main-quest item wins an overlap; among the rest a plain label's exact box beats a bubble's padding, as before.
 const label=items.filter(m=>m.rect&&within(m)).sort((a,b)=>Number(!!b.main)-Number(!!a.main)||Number(!!a.bubble)-Number(!!b.bubble))[0];
 if(label)return label;
 return nearby.find(({m,d})=>!m.bubble&&d<=m.hit)?.m||null;
}
export const discoveryNames={shell:["贝壳","Shell"],crab:["小螃蟹","Crab"],flag:["小旗","Pennant"],leaf:["叶子","Leaves"],thorn:["尖叶","Pointed leaves"],paper:["彩纸","Paper"],spark:["灯芯","Wick"],lantern:["提灯","Lantern"],feather:["羽毛","Feather"],cloud:["云端风景","Cloud view"],book:["书页","Book"],star:["星纹","Star pattern"],stone:["石片","Stone"]};

// A zoomed/cropped portrait canvas exposes only part of the logical map.
// Place labels inside the actual visible rectangle, retaining world coordinates
// and original interaction targets for the existing pointer hit-testing.
export function layoutVisibleMarkerLabels(items,metrics,measure,viewport,avoid=[]){
 const {x,y,w,h}=viewport,u=1/metrics.scale;
 const inset=22*u;
 if(w<=2*inset||h<=2*inset)return [];
 const ox=x+inset,oy=y+inset;
 const shift=q=>({...q,x:q.x-ox,y:q.y-oy});
 const unshift=q=>({...q,x:q.x+ox,y:q.y+oy});
 const visible=items.filter(m=>m.x>=x&&m.x<=x+w&&m.y>=y&&m.y<=y+h);
 return layoutMarkerLabels(visible.map(shift),metrics,measure,w-2*inset,h-2*inset,avoid.map(shift)).map(m=>({
  ...unshift(m),
  origin:m.origin&&[m.origin[0]+ox,m.origin[1]+oy],
  rect:m.rect&&unshift(m.rect),
  ...(m.bubble?{bubble:unshift(m.bubble)}:{})
 }));
}
