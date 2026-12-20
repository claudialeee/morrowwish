/* VIP Starbell: emoji used as UI glyphs are drawn as the line icons from vip-skill-icons.js,
   in the DOM and on canvas, so they never show as empty boxes on devices without an emoji font. */
(()=>{"use strict";
const Icons=window.VipSkillIcons;if(!Icons)return;
const RE=/(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})\uFE0F?)*/gu;
const NAMES={fish:"🐟🐠🎣",coin:"🪙💰",paw:"🐆🐾😸😾🐈🐱😺",heart:"🫶💛💞💗❤💚💖💕",medal:"🏅🏆",flame:"🔥",leaf:"🌿🍃",sprout:"🌵🌱🍀",box:"🧰📦🛢💾🪵",lock:"🔒",yarn:"🧶",
 feather:"✏🪶",crescent:"🌙🌑💤😴",bug:"🐛",bowl:"🍖🍗",gift:"🎁🧧",egg:"🥚",sparkle:"🎉🌟✨⭐💫👍",book:"📖",drop:"💧🩸",swords:"⚔🗡💪",claw:"🪓",butterfly:"🦋",
 map:"🗺",auto:"🤖",hand:"🎮👋🤲",warn:"⚠🔻",crown:"👑",compass:"🧭",jet:"💨",burst:"💥💢",vortex:"🕳🌪🌀",sun:"☀",wave:"🌊",bubbles:"⚗🫧",bolt:"🌩🔌⚡",note:"🎵🎶",
 flower:"🌼🌸🌷🪷",house:"🏠🏡🛖🗼",hammer:"🏗",cart:"🛒",target:"🎯",dot:"🟢🔴",snow:"❄",eye:"🔭",shell:"🐚",pool:"♨",shield:"🛡",ring:"⚙",
 orb:"🔮🌝",comet:"☄🌠",fang:"🦷",leap:"🏃",mirror:"🪞",cloud:"☁",check:"✅",question:"❓❔",bang:"❗",bell:"🔔",bulb:"💡",cap:"🎓",rainbow:"🌈",trash:"🗑",flag:"🏳",gem:"💎",rewind:"⏪",recycle:"♻",speaker:"🔊",mute:"🔇"};
const byGlyph=new Map();for(const [name,list] of Object.entries(NAMES))for(const g of list)byGlyph.set(g,name);
const nameOf=e=>byGlyph.get([...e][0])||"sparkle";
const has=s=>{RE.lastIndex=0;return RE.test(s);};
// DOM: the emoji stays in the text, visually hidden, so code comparing textContent sees no change.
// Splits text into words and icons; an icon touching a non-space character on a side gets a gap there.
// prev/next are the characters just outside the string (a neighbouring node), when known.
const tight=c=>!!c&&!/\s/.test(c);
function segments(text,prev="",next=""){
 const parts=[];let last=0,m;RE.lastIndex=0;
 while((m=RE.exec(text))){if(m.index>last)parts.push(text.slice(last,m.index));
  const end=m.index+m[0].length;parts.push({emoji:m[0],icon:nameOf(m[0]),before:tight(m.index?text[m.index-1]:prev.slice(-1)),after:tight(end<text.length?text[end]:next[0])});last=end;}
 if(last<text.length)parts.push(text.slice(last));
 // Two icons side by side share one gap.
 for(let i=1;i<parts.length;i++)if(typeof parts[i]!=="string"&&typeof parts[i-1]!=="string")parts[i].before=false;
 return parts;
}
const GAP=.25;
const SKIP=new Set(["SCRIPT","STYLE","TEXTAREA","NOSCRIPT","svg"]);
function glyph(part){const g=document.createElement("span");g.className="vip-glyph"+(part.before?" vip-glyph-gap-l":"")+(part.after?" vip-glyph-gap-r":"");g.innerHTML=Icons.icon(part.icon,16);const src=document.createElement("span");src.className="vip-glyph-src";src.textContent=part.emoji;g.append(src);return g;}
function fixText(node){
 const p=node.parentNode,s=node.data;if(!p||p.nodeType!==1||!has(s)||SKIP.has(p.nodeName)||p.closest(".vip-glyph,svg"))return;
 if(p.nodeName==="OPTION"||p.nodeName==="TITLE"){node.data=s.replace(RE,"").replace(/\s{2,}/g," ").trim();return;}
 const frag=document.createDocumentFragment(),side=n=>n&&!n.classList?.contains?.("vip-glyph")?n.textContent||"":"";
 for(const part of segments(s,side(node.previousSibling),side(node.nextSibling)))frag.append(typeof part==="string"?part:glyph(part));
 p.replaceChild(frag,node);
}
function fixTree(root){
 if(root.nodeType===3)return fixText(root);if(root.nodeType!==1||SKIP.has(root.nodeName)||root.closest?.(".vip-glyph"))return;
 for(const el of [root,...root.querySelectorAll("[title]")])if(el.title&&has(el.title))el.title=el.title.replace(RE,"").trim();
 if(!has(root.textContent||""))return;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];let n;while((n=w.nextNode()))if(has(n.data))list.push(n);list.forEach(fixText);
}
function start(){
 fixTree(document.body);
 new MutationObserver(records=>{for(const r of records){if(r.type==="characterData")fixText(r.target);else if(r.type==="attributes"){if(has(r.target.title))r.target.title=r.target.title.replace(RE,"").trim();}else r.addedNodes.forEach(fixTree);}})
  .observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["title"]});
}
if(document.body)start();else document.addEventListener("DOMContentLoaded",start,{once:true});
// Canvas: text runs are drawn as usual and each emoji becomes the matching icon, stroked in the fill colour.
const C=CanvasRenderingContext2D.prototype,fill=C.fillText,stroke=C.strokeText,paths=new Map();
const path2d=name=>{if(!paths.has(name))paths.set(name,new Path2D(Icons.path(name)||Icons.path("sparkle")));return paths.get(name);};
function draw(ctx,orig,text,x,y,maxWidth,icons){
 const size=parseFloat(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1])||12,parts=segments(text);
 const lead=p=>p.before?size*GAP:0,widths=parts.map(p=>typeof p==="string"?ctx.measureText(p).width:lead(p)+size*1.1+(p.after?size*GAP:0)),total=widths.reduce((a,b)=>a+b,0);
 const k=maxWidth>0&&total>maxWidth?maxWidth/total:1,rtl=ctx.direction==="rtl";let align=ctx.textAlign;
 if(align==="start")align=rtl?"right":"left";else if(align==="end")align=rtl?"left":"right";
 const base=ctx.textBaseline,top=base==="middle"?y-size*.5:base==="top"||base==="hanging"?y:base==="bottom"||base==="ideographic"?y-size:y-size*.82;
 ctx.save();ctx.textAlign="left";ctx.translate(x,0);ctx.scale(k,1);
 let cx=align==="center"?-total/2:align==="right"?-total:0;
 parts.forEach((p,i)=>{
  if(typeof p==="string")orig.call(ctx,p,cx,y);
  else if(icons){ctx.save();ctx.translate(cx+lead(p)+size*.05,top);ctx.scale(size/24,size/24);ctx.lineWidth=1.9;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=ctx.fillStyle;ctx.stroke(path2d(p.icon));ctx.restore();}
  cx+=widths[i];
 });
 ctx.restore();
}
C.fillText=function(text,x,y,maxWidth){const s=String(text);if(!has(s))return fill.apply(this,arguments);draw(this,fill,s,x,y,maxWidth,true);};
C.strokeText=function(text,x,y,maxWidth){const s=String(text);if(!has(s))return stroke.apply(this,arguments);draw(this,stroke,s,x,y,maxWidth,false);};
window.VipGlyphs={segments,GAP};
})();
